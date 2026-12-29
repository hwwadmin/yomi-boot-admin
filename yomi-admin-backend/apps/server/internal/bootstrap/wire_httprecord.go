package bootstrap

import (
	"context"

	appconsumer "yomi-admin-backend/apps/server/internal/consumer"
	apphandler "yomi-admin-backend/apps/server/internal/handler"
	httprecoreusecase "yomi-admin-backend/apps/server/internal/usecase/httprecord"

	"github.com/hwwadmin/yomi-boot/component/core/accesslog"
	"github.com/hwwadmin/yomi-boot/component/core/router"
	"github.com/hwwadmin/yomi-boot/plugin"
	"github.com/hwwadmin/yomi-boot/plugin/contract/records"
)

// 仅在本进程需要消费访问记录时提供处理器，不依赖 HTTP 引擎。
func recordHandlerDefinition() plugin.Definition {
	spec := plugin.Value(records.Handler, []plugin.Port{modules.Port()}, func(_ context.Context, s plugin.Scope) (accesslog.Handler, error) {
		c := plugin.MustGet(s, modules)
		return appconsumer.NewHttpRecordConsumer(httprecoreusecase.NewSaveRecordUsecase(c.records.Records)), nil
	}, nil)
	spec.OnDemand = true
	return plugin.Fixed("admin.record-handler", spec)
}

// newHttpRecordRegistrar 组装 HTTP 访问记录查询模块
func newHttpRecordRegistrar(c container) router.Registrar {
	return apphandler.NewHttpRecordHandler(
		httprecoreusecase.NewPageRecordsUsecase(c.records.Records),
		httprecoreusecase.NewGetRecordUsecase(c.records.Records),
	)
}
