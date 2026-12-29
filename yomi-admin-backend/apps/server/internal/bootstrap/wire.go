package bootstrap

import (
	"context"
	"yomi-admin-backend/apps/server/internal/middleware"
	"yomi-admin-backend/apps/server/internal/support/superadmin"

	svcconfig "yomi-admin-backend/apps/server/internal/config"

	superadminredislock "yomi-admin-backend/apps/server/internal/support/superadmin/redislock"

	"github.com/hwwadmin/yomi-boot/boot/server"
	"github.com/hwwadmin/yomi-boot/component/core/config"
	corehandler "github.com/hwwadmin/yomi-boot/component/core/handler"
	"github.com/hwwadmin/yomi-boot/component/core/router"
	"github.com/hwwadmin/yomi-boot/plugin"
	routerplugin "github.com/hwwadmin/yomi-boot/plugin/builtin/router"
	"github.com/hwwadmin/yomi-boot/plugin/contract/base"

	"github.com/gin-gonic/gin"
)

func routesDefinition() plugin.Definition {
	return plugin.Definition{
		ID:       "admin.routes",
		Sections: []string{svcconfig.SectionKey, routerplugin.SectionKey},
		Decide: func(cfg *config.Config) (plugin.Spec, error) {
			biz := config.MustSection[svcconfig.BootConfig](cfg, svcconfig.SectionKey)
			http := config.MustSection[routerplugin.BootConfig](cfg, routerplugin.SectionKey).ToConfig()
			needs := []plugin.Port{modules.Port(), base.App.Port()}
			if biz.Audit.EnabledOrDefault() {
				needs = append(needs, recorder.Port())
			}
			return plugin.Value(server.Routes, needs, func(ctx context.Context, s plugin.Scope) (server.Routing, error) {
				c := plugin.MustGet(s, modules)
				if biz.Audit.EnabledOrDefault() {
					c.auditRecorder = plugin.MustGet(s, recorder)
				}
				health := corehandler.NewHealthHandler("/api/v1/health", "/api/v1/health/ops", plugin.MustGet(s, base.App))
				registrars := wire(c, health)
				if biz.Docs.EnabledOrDefault() {
					registrars = append(registrars, newDocsRegistrar(ctx, http))
				}
				skip, anonymous := splitPublicRoutes(biz.Auth.PublicRoutes())
				return server.Routing{
					Registrars:     registrars,
					AnonymousPaths: anonymous,
					Middlewares: []gin.HandlerFunc{
						middleware.ActiveUser(c.users.Users, c.token),
						middleware.RBAC(c.rbac.Auth, skip),
					},
				}, nil
			}, nil), nil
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
