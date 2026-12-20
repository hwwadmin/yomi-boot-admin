// Package handler 入口适配层：HTTP 路由与插件消费回调
package handler

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	rbacusecase "yomi-admin-backend/apps/server/internal/usecase/rbac"

	rbacenums "yomi-admin-backend/domains/rbac/pkg/shared/enums"

	corehandler "github.com/hwwadmin/yomi-boot/component/core/handler"
	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"

	"github.com/gin-gonic/gin"
)

// PermissionGroupHandler 权限组管理路由
type PermissionGroupHandler struct {
	pageUC            *rbacusecase.PagePermissionGroupsUsecase
	getUC             *rbacusecase.GetPermissionGroupUsecase
	createUC          *rbacusecase.CreatePermissionGroupUsecase
	updateUC          *rbacusecase.UpdatePermissionGroupUsecase
	deleteUC          *rbacusecase.DeletePermissionGroupUsecase
	setStatusUC       *rbacusecase.SetPermissionGroupStatusUsecase
	bindPermissionsUC *rbacusecase.BindGroupPermissionsUsecase
}

// PermissionGroupHandlerDeps 权限组管理 Handler 依赖
type PermissionGroupHandlerDeps struct {
	Page            *rbacusecase.PagePermissionGroupsUsecase
	Get             *rbacusecase.GetPermissionGroupUsecase
	Create          *rbacusecase.CreatePermissionGroupUsecase
	Update          *rbacusecase.UpdatePermissionGroupUsecase
	Delete          *rbacusecase.DeletePermissionGroupUsecase
	SetStatus       *rbacusecase.SetPermissionGroupStatusUsecase
	BindPermissions *rbacusecase.BindGroupPermissionsUsecase
}

// NewPermissionGroupHandler 创建权限组 Handler
func NewPermissionGroupHandler(deps PermissionGroupHandlerDeps) *PermissionGroupHandler {
	return &PermissionGroupHandler{
		pageUC:            deps.Page,
		getUC:             deps.Get,
		createUC:          deps.Create,
		updateUC:          deps.Update,
		deleteUC:          deps.Delete,
		setStatusUC:       deps.SetStatus,
		bindPermissionsUC: deps.BindPermissions,
	}
}

// Routes 注册权限组管理路由
func (h *PermissionGroupHandler) Routes(router *gin.RouterGroup) {
	router.GET("/api/system/permission-group", h.page)
	router.GET("/api/system/permission-group/detail", h.get)
	router.POST("/api/system/permission-group/create", h.create)
	router.POST("/api/system/permission-group/update", h.update)
	router.POST("/api/system/permission-group/delete", h.delete)
	router.POST("/api/system/permission-group/set-status", h.setStatus)
	router.POST("/api/system/permission-group/bind-permission", h.bindPermissions)
}

func (h *PermissionGroupHandler) page(c *gin.Context) {
	in := &view.PagePermissionGroupsInput{
		PageInput: dto.PageInput{Page: httpx.QueryInt(c, "page", 1), PageSize: httpx.QueryInt(c, "pageSize", 10)},
		Keyword:   c.Query("keyword"),
		Status:    rbacenums.Status(c.Query("status")),
	}
	httpx.Handle(c, func(ctx context.Context) (dto.PageOutput[view.PermissionGroupItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *PermissionGroupHandler) get(c *gin.Context) {
	id, ok := httpx.QueryID(c, "id")
	if !ok {
		return
	}
	httpx.Handle(c, func(ctx context.Context) (*view.PermissionGroupDetailOutput, error) {
		return h.getUC.Execute(ctx, id)
	})
}

func (h *PermissionGroupHandler) create(c *gin.Context) {
	var in view.CreatePermissionGroupInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	in.IdempotencyKey = httpx.IdempotencyKey(c)
	httpx.Handle(c, func(ctx context.Context) (*view.PermissionGroupItem, error) {
		return h.createUC.Execute(ctx, &in)
	})
}

func (h *PermissionGroupHandler) update(c *gin.Context) {
	var in view.UpdatePermissionGroupInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(c, func(ctx context.Context) error {
		return h.updateUC.Execute(ctx, &in)
	})
}

func (h *PermissionGroupHandler) delete(c *gin.Context) {
	var in view.DeletePermissionGroupInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(c, func(ctx context.Context) error {
		return h.deleteUC.Execute(ctx, &in)
	})
}

func (h *PermissionGroupHandler) setStatus(c *gin.Context) {
	var in view.SetPermissionGroupStatusInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(c, func(ctx context.Context) error {
		return h.setStatusUC.Execute(ctx, &in)
	})
}

func (h *PermissionGroupHandler) bindPermissions(c *gin.Context) {
	var in view.BindGroupPermissionsInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(c, func(ctx context.Context) error {
		return h.bindPermissionsUC.Execute(ctx, &in)
	})
}
