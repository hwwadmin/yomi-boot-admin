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

// PermissionHandler 权限目录管理路由
type PermissionHandler struct {
	pageUC      *rbacusecase.PagePermissionsUsecase
	createUC    *rbacusecase.CreatePermissionUsecase
	updateUC    *rbacusecase.UpdatePermissionUsecase
	deleteUC    *rbacusecase.DeletePermissionUsecase
	setStatusUC *rbacusecase.SetPermissionStatusUsecase
}

// PermissionHandlerDeps 权限目录 Handler 依赖
type PermissionHandlerDeps struct {
	Page      *rbacusecase.PagePermissionsUsecase
	Create    *rbacusecase.CreatePermissionUsecase
	Update    *rbacusecase.UpdatePermissionUsecase
	Delete    *rbacusecase.DeletePermissionUsecase
	SetStatus *rbacusecase.SetPermissionStatusUsecase
}

// NewPermissionHandler 创建权限 Handler
func NewPermissionHandler(deps PermissionHandlerDeps) *PermissionHandler {
	return &PermissionHandler{
		pageUC:      deps.Page,
		createUC:    deps.Create,
		updateUC:    deps.Update,
		deleteUC:    deps.Delete,
		setStatusUC: deps.SetStatus,
	}
}

// Routes 注册权限目录管理路由
func (h *PermissionHandler) Routes(router *gin.RouterGroup) {
	router.GET("/api/system/permission", h.page)
	router.POST("/api/system/permission/create", h.create)
	router.POST("/api/system/permission/update", h.update)
	router.POST("/api/system/permission/delete", h.delete)
	router.POST("/api/system/permission/set-status", h.setStatus)
}

func (h *PermissionHandler) page(c *gin.Context) {
	in := &view.PagePermissionsInput{
		PageInput: dto.PageInput{Page: httpx.QueryInt(c, "page", 1), PageSize: httpx.QueryInt(c, "pageSize", 10)},
		Keyword:   c.Query("keyword"),
		Type:      rbacenums.PermissionType(c.Query("type")),
		Status:    rbacenums.Status(c.Query("status")),
	}
	httpx.Handle(c, func(ctx context.Context) (dto.PageOutput[view.PermissionItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *PermissionHandler) create(c *gin.Context) {
	var in view.CreatePermissionInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	in.IdempotencyKey = httpx.IdempotencyKey(c)
	httpx.Handle(c, func(ctx context.Context) (*view.PermissionItem, error) {
		return h.createUC.Execute(ctx, &in)
	})
}

func (h *PermissionHandler) update(c *gin.Context) {
	var in view.UpdatePermissionInput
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

func (h *PermissionHandler) delete(c *gin.Context) {
	var in view.DeletePermissionInput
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

func (h *PermissionHandler) setStatus(c *gin.Context) {
	var in view.SetPermissionStatusInput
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
