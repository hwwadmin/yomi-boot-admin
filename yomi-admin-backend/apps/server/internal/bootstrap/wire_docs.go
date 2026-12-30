package bootstrap

import (
	"context"
	"fmt"

	apphandler "yomi-admin-backend/apps/server/internal/handler"

	"github.com/hwwadmin/yomi-boot/logger"
	"github.com/hwwadmin/yomi-boot/web/router"
)

func newDocsRegistrar(ctx context.Context, httpCfg router.Config) router.Registrar {
	logger.Info(ctx, "API 文档已启用",
		"url", fmt.Sprintf("http://127.0.0.1:%d%s/api/system/api-doc", httpCfg.Port, httpCfg.RouterPrefixClean()))
	return apphandler.NewApiDocHandler(httpCfg.RouterPrefixClean())
}
