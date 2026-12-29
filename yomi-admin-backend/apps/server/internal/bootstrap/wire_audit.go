package bootstrap

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support/audit"

	svcconfig "yomi-admin-backend/apps/server/internal/config"
	apphandler "yomi-admin-backend/apps/server/internal/handler"

	auditlogusecase "yomi-admin-backend/apps/server/internal/usecase/auditlog"

	"github.com/hwwadmin/yomi-boot/component/core/router"
	"github.com/hwwadmin/yomi-boot/plugin"
	"github.com/hwwadmin/yomi-boot/plugin/contract/ids"
)

// newAuditLogRegistrar 组装操作审计日志查询模块
func newAuditLogRegistrar(c container) router.Registrar {
	return apphandler.NewAuditLogHandler(apphandler.AuditLogHandlerDeps{
		Page: auditlogusecase.NewPageLogsUsecase(c.audit.Reader, c.users.Users),
	})
}

var recorder = plugin.Define[audit.Recorder]("admin.audit.recorder")

func auditDefinition() plugin.Definition {
	return plugin.Configured("admin.audit", svcconfig.SectionKey, func(cfg *svcconfig.BootConfig) plugin.Spec {
		if !cfg.Audit.EnabledOrDefault() {
			return plugin.Disabled("biz.audit.enabled=false")
		}
		return plugin.Spec{
			Enabled:  true,
			Requires: []plugin.Port{modules.Port(), ids.Primary.Port()},
			Provides: []plugin.Port{recorder.Port()},
			New:      func() plugin.Unit { return &auditUnit{} },
		}
	}).ActivatedBy("biz.audit.enabled")
}

type auditUnit struct {
	queue *audit.TwoPhaseRecorder
}

func (u *auditUnit) Init(_ context.Context, s plugin.Scope) error {
	u.queue = audit.NewTwoPhaseRecorder(plugin.MustGet(s, modules).audit.Writer, plugin.MustGet(s, ids.Primary))
	return plugin.Provide(s, recorder, audit.Recorder(u.queue))
}

// 消费本地队列不领取外部任务。即使启动回滚也要结束消费者。
func (u *auditUnit) Start(_ context.Context, tasks plugin.Tasks) error {
	return tasks.Serve("audit-writer", func(w plugin.Work) error {
		u.queue.Run(w.Active)
		return nil
	})
}

// 路由依赖 recorder，框架会先等 HTTP 请求结束，再封闭队列。
func (u *auditUnit) Drain(ctx context.Context) error { return u.queue.Drain(ctx) }
func (*auditUnit) Close(context.Context) error       { return nil }
