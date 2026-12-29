// Package bootstrap 编排层装配入口
package bootstrap

import (
	"context"
	"fmt"
	"time"
	"yomi-admin-backend/apps/server/internal/support"
	"yomi-admin-backend/apps/server/internal/support/audit"
	"yomi-admin-backend/apps/server/internal/support/loginguard"
	"yomi-admin-backend/persist/orm"

	svcconfig "yomi-admin-backend/apps/server/internal/config"

	authusecase "yomi-admin-backend/apps/server/internal/usecase/auth"
	userusecase "yomi-admin-backend/apps/server/internal/usecase/user"
	auditlogprovider "yomi-admin-backend/domains/auditlog/provider"
	httprecordprovider "yomi-admin-backend/domains/httprecord/provider"
	rbacprovider "yomi-admin-backend/domains/rbac/provider"
	sysparamprovider "yomi-admin-backend/domains/sysparam/provider"
	userprovider "yomi-admin-backend/domains/user/provider"

	"github.com/hwwadmin/yomi-boot/boot"
	"github.com/hwwadmin/yomi-boot/boot/app"
	"github.com/hwwadmin/yomi-boot/component/common/captcha"
	"github.com/hwwadmin/yomi-boot/component/common/db/tx"
	"github.com/hwwadmin/yomi-boot/component/common/distlock"
	frameworkidem "github.com/hwwadmin/yomi-boot/component/common/idempotency"
	"github.com/hwwadmin/yomi-boot/component/common/redisratelimit"
	"github.com/hwwadmin/yomi-boot/plugin"
	"github.com/hwwadmin/yomi-boot/plugin/contract/cache"
	"github.com/hwwadmin/yomi-boot/plugin/contract/database"
	"github.com/hwwadmin/yomi-boot/plugin/contract/ids"
	"github.com/hwwadmin/yomi-boot/plugin/contract/ratelimit"
	"github.com/hwwadmin/yomi-boot/plugin/contract/tokens"
)

// New 为每个应用单独创建配置、业务模块和后台任务。
func New(opts app.Options) (*app.Builder, error) {
	if opts.ShutdownTimeout == 0 {
		opts.ShutdownTimeout = 10 * time.Second
	}
	b, err := boot.New(opts)
	if err != nil {
		return nil, err
	}
	if err := b.Section(svcconfig.ConfigSection); err != nil {
		return nil, err
	}
	if err := b.Use(sessionDefinition(), modulesDefinition(), recordHandlerDefinition(),
		auditDefinition(), rbacRefreshDefinition(), routesDefinition()); err != nil {
		return nil, err
	}
	return b, nil
}

var (
	sessions = plugin.Define[userusecase.SessionTokens]("admin.sessions")
	modules  = plugin.Define[container]("admin.modules")
)

// 令牌服务只承诺基础操作。会话管理还需要按用户列举，在启动时检查一次。
func sessionDefinition() plugin.Definition {
	return plugin.Fixed("admin.sessions", plugin.Value(sessions, []plugin.Port{tokens.Service.Port()},
		func(_ context.Context, s plugin.Scope) (userusecase.SessionTokens, error) {
			svc, ok := plugin.MustGet(s, tokens.Service).(userusecase.SessionTokens)
			if !ok {
				return nil, fmt.Errorf("yomi-admin: 令牌服务未提供 ListByUserID，无法启用用户会话管理")
			}
			return svc, nil
		}, nil))
}

type container struct {
	users           userprovider.Module
	rbac            rbacprovider.Module
	records         httprecordprovider.Module
	audit           auditlogprovider.Module
	auditRecorder   audit.Recorder
	sysparam        sysparamprovider.Module
	tx              tx.Executor
	token           userusecase.SessionTokens
	idem            *frameworkidem.Guard
	idemReplay      support.IdempotencyReplayChecker
	limiter         redisratelimit.LimitService
	captcha         *authusecase.GenerateCaptchaUsecase
	captchaVerifier *support.CaptchaVerifier
	loginGuard      *loginguard.Guard
	loginConfig     *authusecase.LoginConfigUsecase
	lock            distlock.DistLockFactory
}

func modulesDefinition() plugin.Definition {
	return plugin.Configured("admin.modules", svcconfig.SectionKey, func(cfg *svcconfig.BootConfig) plugin.Spec {
		limit := ratelimit.Limit
		if cfg.Captcha.RefreshInterval() > 0 || cfg.LoginGuard.EnabledOrDefault() {
			limit = ratelimit.Enforced
		}
		needs := []plugin.Port{
			database.Primary.Port(), database.Tx.Port(), ids.Primary.Port(), cache.Service.Port(),
			cache.Locks.Port(), sessions.Port(), limit.Port(),
		}
		return plugin.Value(modules, needs, func(_ context.Context, s plugin.Scope) (container, error) {
			return provideModules(s, cfg, plugin.MustGet(s, limit))
		}, nil)
	}).ActivatedBy()
}

func provideModules(s plugin.Scope, cfg *svcconfig.BootConfig, limiter redisratelimit.LimitService) (container, error) {
	db := plugin.MustGet(s, database.Primary)
	executor := plugin.MustGet(s, database.Tx)
	generator := plugin.MustGet(s, ids.Primary)
	redis := plugin.MustGet(s, cache.Service)
	locks := plugin.MustGet(s, cache.Locks)
	orm.SuppressCanceledSQLLog(db.Root)

	idemRepo := frameworkidem.NewRepository(db.Root)
	captchaStore, err := captcha.NewRedisStore(redis, captcha.RedisStoreConfig{
		KeyPrefix: cfg.Captcha.KeyPrefixOrDefault(),
	})
	if err != nil {
		return container{}, err
	}
	captchaService, err := captcha.New(captchaStore, cfg.Captcha.ToConfig())
	if err != nil {
		return container{}, err
	}

	rbacModule, err := rbacprovider.Provide(rbacprovider.Deps{
		DB: db.Root, DBType: db.Dialect, IDGenerator: generator,
		Redis: redis, Locks: locks, Tx: executor, Cache: toRbacCacheOptions(cfg.Rbac.Cache),
	})
	if err != nil {
		return container{}, err
	}
	return container{
		users: userprovider.Provide(userprovider.Deps{
			DB: db.Root, DBType: db.Dialect, IDGenerator: generator,
		}),
		rbac: rbacModule,
		records: httprecordprovider.Provide(httprecordprovider.Deps{
			DB: db.Root, IDGenerator: generator,
		}),
		audit: auditlogprovider.Provide(auditlogprovider.Deps{
			DB: db.Root, IDGenerator: generator,
		}),
		sysparam: sysparamprovider.Provide(sysparamprovider.Deps{
			DB: db.Root, DBType: db.Dialect, IDGenerator: generator,
		}),
		tx:              executor,
		token:           plugin.MustGet(s, sessions),
		idem:            frameworkidem.NewGuard(idemRepo, generator, redis, locks),
		idemReplay:      support.NewIdempotencyReplayChecker(idemRepo),
		limiter:         limiter,
		captcha:         authusecase.NewGenerateCaptchaUsecase(captchaService, limiter, cfg.Captcha.RefreshInterval()),
		captchaVerifier: support.NewCaptchaVerifier(captchaService, cfg.Captcha.EnabledOrDefault()),
		loginGuard:      loginguard.New(redis, limiter, cfg.LoginGuard.ToPolicy()),
		loginConfig:     authusecase.NewLoginConfigUsecase(cfg.Captcha.EnabledOrDefault()),
		lock:            locks,
	}, nil
}

// toRbacCacheOptions 将业务配置段转换为 RBAC 缓存的装配参数
func toRbacCacheOptions(cfg svcconfig.RbacCacheConfig) rbacprovider.CacheOptions {
	return rbacprovider.CacheOptions{
		Enabled:         cfg.EnabledOrDefault(),
		Key:             cfg.KeyOrDefault(),
		LockKey:         cfg.LockKeyOrDefault(),
		MaxBytes:        cfg.MaxBytesOrDefault(),
		LockWait:        cfg.LockWait(),
		BootstrapWarmup: cfg.BootstrapWarmupOrDefault(),
		RefreshInterval: cfg.RefreshInterval(),
		MemorySync:      cfg.MemorySyncOrDefault(),
	}
}
