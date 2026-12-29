package bootstrap

import (
	"context"

	svcconfig "yomi-admin-backend/apps/server/internal/config"
	apphandler "yomi-admin-backend/apps/server/internal/handler"
	rbacusecase "yomi-admin-backend/apps/server/internal/usecase/rbac"

	"github.com/hwwadmin/yomi-boot/component/core/router"
	"github.com/hwwadmin/yomi-boot/plugin"
)

// newRbacRegistrars 组装 RBAC 模块：角色、权限目录、权限组与鉴权缓存维护
func newRbacRegistrars(c container) []router.Registrar {
	return []router.Registrar{
		apphandler.NewRoleHandler(apphandler.RoleHandlerDeps{
			Page:       rbacusecase.NewPageRolesUsecase(c.rbac.Admin),
			Get:        rbacusecase.NewGetRoleUsecase(c.rbac.Admin),
			Create:     rbacusecase.NewCreateRoleUsecase(c.rbac.Admin, c.idem, c.tx),
			Update:     rbacusecase.NewUpdateRoleUsecase(c.rbac.Admin),
			Delete:     rbacusecase.NewDeleteRoleUsecase(c.rbac.Admin, c.tx),
			SetStatus:  rbacusecase.NewSetRoleStatusUsecase(c.rbac.Admin),
			BindGroups: rbacusecase.NewBindRoleGroupsUsecase(c.rbac.Admin, c.tx),
		}),
		apphandler.NewPermissionHandler(apphandler.PermissionHandlerDeps{
			Page:      rbacusecase.NewPagePermissionsUsecase(c.rbac.Admin),
			Create:    rbacusecase.NewCreatePermissionUsecase(c.rbac.Admin, c.idem, c.tx),
			Update:    rbacusecase.NewUpdatePermissionUsecase(c.rbac.Admin),
			Delete:    rbacusecase.NewDeletePermissionUsecase(c.rbac.Admin, c.tx),
			SetStatus: rbacusecase.NewSetPermissionStatusUsecase(c.rbac.Admin),
		}),
		apphandler.NewPermissionGroupHandler(apphandler.PermissionGroupHandlerDeps{
			Page:            rbacusecase.NewPagePermissionGroupsUsecase(c.rbac.Admin),
			Get:             rbacusecase.NewGetPermissionGroupUsecase(c.rbac.Admin),
			Create:          rbacusecase.NewCreatePermissionGroupUsecase(c.rbac.Admin, c.idem, c.tx),
			Update:          rbacusecase.NewUpdatePermissionGroupUsecase(c.rbac.Admin),
			Delete:          rbacusecase.NewDeletePermissionGroupUsecase(c.rbac.Admin, c.tx),
			SetStatus:       rbacusecase.NewSetPermissionGroupStatusUsecase(c.rbac.Admin),
			BindPermissions: rbacusecase.NewBindGroupPermissionsUsecase(c.rbac.Admin, c.tx),
		}),
		apphandler.NewRbacCacheHandler(rbacusecase.NewRefreshRbacCacheUsecase(c.rbac.Cache)),
	}
}

func rbacRefreshDefinition() plugin.Definition {
	return plugin.Configured("admin.rbac-refresh", svcconfig.SectionKey, func(cfg *svcconfig.BootConfig) plugin.Spec {
		cache := toRbacCacheOptions(cfg.Rbac.Cache)
		if !cache.Enabled || (!cache.BootstrapWarmup && cache.RefreshInterval <= 0 && cache.MemorySync <= 0) {
			return plugin.Disabled("RBAC 未启用后台刷新")
		}
		return plugin.JobSpec([]plugin.Port{modules.Port()}, func(s plugin.Scope) plugin.StartFunc {
			register := plugin.MustGet(s, modules).rbac.RegisterBackground
			return func(_ context.Context, tasks plugin.Tasks) error {
				return register(tasks)
			}
		})
	}).ActivatedBy("biz.rbac.cache.enabled")
}
