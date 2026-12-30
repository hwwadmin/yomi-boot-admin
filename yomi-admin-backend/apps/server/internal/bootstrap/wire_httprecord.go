package bootstrap

import (
	appconsumer "yomi-admin-backend/apps/server/internal/consumer"
	apphandler "yomi-admin-backend/apps/server/internal/handler"
	httprecoreusecase "yomi-admin-backend/apps/server/internal/usecase/httprecord"

	"github.com/hwwadmin/yomi-boot-infra/httprecord/accesslog"
	"github.com/hwwadmin/yomi-boot/web/router"
)

func recordHandler(c container) accesslog.Handler {
	return appconsumer.NewHttpRecordConsumer(httprecoreusecase.NewSaveRecordUsecase(c.records.Records))
}

// newHttpRecordRegistrar 组装 HTTP 访问记录查询模块
func newHttpRecordRegistrar(c container) router.Registrar {
	return apphandler.NewHttpRecordHandler(
		httprecoreusecase.NewPageRecordsUsecase(c.records.Records),
		httprecoreusecase.NewGetRecordUsecase(c.records.Records),
	)
}
