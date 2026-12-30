package bootstrap

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support/audit"

	apphandler "yomi-admin-backend/apps/server/internal/handler"

	auditlogusecase "yomi-admin-backend/apps/server/internal/usecase/auditlog"

	"github.com/hwwadmin/yomi-boot/app"
	"github.com/hwwadmin/yomi-boot/task"
	"github.com/hwwadmin/yomi-boot/web/router"
)

// newAuditLogRegistrar 组装操作审计日志查询模块
func newAuditLogRegistrar(c container) router.Registrar {
	return apphandler.NewAuditLogHandler(apphandler.AuditLogHandlerDeps{
		Page: auditlogusecase.NewPageLogsUsecase(c.audit.Reader, c.users.Users),
	})
}

// 审计队列消费本地消息，使用 Active 让在途请求有时间写完。
func auditHooks(queue *audit.TwoPhaseRecorder, bind func(context.Context) context.Context) app.Hooks {
	return app.Hooks{
		Bind:  bind,
		Drain: queue.Drain,
		Start: func(_ context.Context, g task.Group) error {
			return g.Serve("audit-writer", func(w task.Work) error {
				queue.Run(w.Active)
				return nil
			})
		},
	}
}
