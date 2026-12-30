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

	"github.com/hwwadmin/yomi-boot-infra/captcha"
	database "github.com/hwwadmin/yomi-boot-infra/database/contract"
	"github.com/hwwadmin/yomi-boot-infra/database/tx"
	"github.com/hwwadmin/yomi-boot-infra/distlock"
	"github.com/hwwadmin/yomi-boot-infra/httprecord"
	"github.com/hwwadmin/yomi-boot-infra/httprecord/accesslog"
	httprecordsetup "github.com/hwwadmin/yomi-boot-infra/httprecord/setup"
	frameworkidem "github.com/hwwadmin/yomi-boot-infra/idempotency"
	redisratelimit "github.com/hwwadmin/yomi-boot-infra/ratelimit"
	cache "github.com/hwwadmin/yomi-boot-infra/redis/contract"
	"github.com/hwwadmin/yomi-boot-infra/snowflake"
	"github.com/hwwadmin/yomi-boot-infra/standard"
	"github.com/hwwadmin/yomi-boot/app"
	"github.com/hwwadmin/yomi-boot/config"
	"github.com/hwwadmin/yomi-boot/task"
	"github.com/hwwadmin/yomi-boot/web"
)

type serverConfig struct {
	Infra  standard.Config
	Biz    svcconfig.BootConfig
	Memory httprecord.MemoryConfig
}

// 先校验整个部署配置，再建立网络连接。
func loadConfig(path string) (serverConfig, error) {
	var c serverConfig
	sections := append(c.Infra.Sections(), config.Bind(svcconfig.SectionKey, &c.Biz))
	if err := config.Load(path, sections...); err != nil {
		return c, err
	}
	if err := c.Infra.Validate(); err != nil {
		return c, err
	}
	if !c.Infra.DB.EnabledOrDefault() || !c.Infra.Redis.EnabledOrDefault() || !c.Infra.Token.EnabledOrDefault() {
		return c, fmt.Errorf("yomi-admin 需要启用 db、redis 和 token")
	}
	if (c.Biz.Captcha.RefreshInterval() > 0 || c.Biz.LoginGuard.EnabledOrDefault()) && !c.Infra.RateLimit.EnabledOrDefault() {
		return c, fmt.Errorf("验证码刷新和登录防护需要启用 ratelimit")
	}
	if c.Infra.Record.Enabled || c.Infra.Record.Subscribe() {
		opts, err := c.Infra.Record.MemoryConfig()
		if err != nil {
			return c, err
		}
		c.Memory = opts
	}
	return c, nil
}

func New(path string) (*app.Runtime, error) {
	c, err := loadConfig(path)
	if err != nil {
		return nil, err
	}
	return app.New(app.Options{ShutdownTimeout: 10 * time.Second}, c.start), nil
}

func (cfg serverConfig) start(ctx context.Context, r *app.Runtime) error {
	s, err := standard.Open(ctx, r, cfg.Infra)
	if err != nil {
		return err
	}
	c, err := provideModules(&cfg.Biz, s.DB, s.Tx, s.IDs, s.Redis, s.Locks, s.Limiter, s.Tokens)
	if err != nil {
		return err
	}
	bind := s.Log.BindContext
	if cfg.Biz.Audit.EnabledOrDefault() {
		queue := audit.NewTwoPhaseRecorder(c.audit.Writer, s.IDs)
		c.auditRecorder = queue
		r.Manage("admin.audit", auditHooks(queue, bind))
	}
	var records accesslog.Service
	if cfg.Infra.Record.Enabled {
		records, err = httprecordsetup.OpenMemory(r, cfg.Memory, recordHandler(c), bind)
		if err != nil {
			return err
		}
	}
	// 是否预热和周期刷新由 RBAC 模块根据自身配置决定。
	r.Manage("admin.rbac-refresh", app.Hooks{
		Bind: bind,
		Start: func(_ context.Context, g task.Group) error {
			return c.rbac.RegisterBackground(g)
		},
	})
	routing := routes(bind(ctx), c, &cfg.Biz, s.App, cfg.Infra.Web.HTTP.ToConfig())
	listener, err := standard.NewListener(cfg.Infra, s, routing, records)
	if err != nil {
		return err
	}
	// 请求排空之后再封闭两条写入队列，最后释放连接池。
	web.Serve(r, listener, bind)
	return nil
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

func provideModules(
	cfg *svcconfig.BootConfig,
	db database.Source,
	executor tx.Executor,
	generator snowflake.Generator,
	redis cache.Commands,
	lockFactory distlock.DistLockFactory,
	limiter redisratelimit.LimitService,
	token userusecase.SessionTokens,
) (container, error) {
	store, err := orm.Open(db.Root, db.Dialect)
	if err != nil {
		return container{}, err
	}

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
		DB: store, DBType: db.Dialect, IDGenerator: generator,
		Redis: redis, Locks: lockFactory, Tx: executor, Cache: toRbacCacheOptions(cfg.Rbac.Cache),
	})
	if err != nil {
		return container{}, err
	}
	return container{
		users: userprovider.Provide(userprovider.Deps{
			DB: store, DBType: db.Dialect, IDGenerator: generator,
		}),
		rbac: rbacModule,
		records: httprecordprovider.Provide(httprecordprovider.Deps{
			DB: store, IDGenerator: generator,
		}),
		audit: auditlogprovider.Provide(auditlogprovider.Deps{
			DB: store, IDGenerator: generator,
		}),
		sysparam: sysparamprovider.Provide(sysparamprovider.Deps{
			DB: store, DBType: db.Dialect, IDGenerator: generator,
		}),
		tx:              executor,
		token:           token,
		idem:            frameworkidem.NewGuard(idemRepo, generator, redis, lockFactory),
		idemReplay:      support.NewIdempotencyReplayChecker(idemRepo),
		limiter:         limiter,
		captcha:         authusecase.NewGenerateCaptchaUsecase(captchaService, limiter, cfg.Captcha.RefreshInterval()),
		captchaVerifier: support.NewCaptchaVerifier(captchaService, cfg.Captcha.EnabledOrDefault()),
		loginGuard:      loginguard.New(redis, limiter, cfg.LoginGuard.ToPolicy()),
		loginConfig:     authusecase.NewLoginConfigUsecase(cfg.Captcha.EnabledOrDefault()),
		lock:            lockFactory,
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
