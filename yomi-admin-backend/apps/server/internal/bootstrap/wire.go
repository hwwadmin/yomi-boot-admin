package bootstrap

import (
	"context"
	"yomi-admin-backend/apps/server/internal/middleware"
	"yomi-admin-backend/apps/server/internal/support/superadmin"

	svcconfig "yomi-admin-backend/apps/server/internal/config"

	superadminredislock "yomi-admin-backend/apps/server/internal/support/superadmin/redislock"

	"github.com/hwwadmin/yomi-boot/appctx"
	"github.com/hwwadmin/yomi-boot/web"
	corehandler "github.com/hwwadmin/yomi-boot/web/handler"
	"github.com/hwwadmin/yomi-boot/web/router"
)

const (
	healthPath = "/api/v1/health"
	opsPath    = "/api/v1/health/ops"
)

func routes(ctx context.Context, c container, biz *svcconfig.BootConfig, info appctx.AppCtx, http router.Config) web.Routing {
	health := corehandler.NewHealthHandler(healthPath, opsPath, info)
	registrars := wire(c, health)
	if biz.Docs.EnabledOrDefault() {
		registrars = append(registrars, newDocsRegistrar(ctx, http))
	}
	skip, anonymous := splitPublicRoutes(biz.Auth.PublicRoutes())
	return web.Routing{
		Registrars:     registrars,
		AnonymousPaths: anonymous,
		Middlewares: []router.Middleware{
			middleware.ActiveUser(c.users.Users, c.token),
			middleware.RBAC(c.rbac.Auth, skip),
		},
	}
}

func wire(c container, health router.Registrar) []router.Registrar {
	guard := superadmin.New(c.users.Users, c.rbac.Admin, superadminredislock.New(c.lock))

	registrars := []router.Registrar{
		health,
		newAuthRegistrar(c),
		newUserRegistrar(c, guard),
		newUserSessionRegistrar(c.token, guard),
	}
	registrars = append(registrars, newRbacRegistrars(c)...)
	registrars = append(registrars,
		newHttpRecordRegistrar(c),
		newSysParamRegistrar(c),
		newAuditLogRegistrar(c),
	)
	return registrars
}

// splitPublicRoutes 把公开路由拆成 RBAC 跳过集合与免令牌路径清单。
//
// RBAC 跳过键为"方法 + 完整路径"；免令牌清单只取 token=false 的条目，
// 因为令牌中间件只能按路径跳过。
func splitPublicRoutes(routes []svcconfig.PublicRoute) (map[string]struct{}, []string) {
	skip := make(map[string]struct{}, len(routes))
	anonymous := make([]string, 0, len(routes))
	for _, route := range routes {
		skip[route.Method+" "+route.Path] = struct{}{}
		if !route.Token {
			anonymous = append(anonymous, route.Path)
		}
	}
	return skip, anonymous
}
