// Package handler 入口适配层：HTTP 路由
package handler

import (
	"context"
	"net/http"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	rbacusecase "yomi-admin-backend/apps/server/internal/usecase/rbac"

	rbacenums "yomi-admin-backend/domains/rbac/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	corehandler "github.com/hwwadmin/yomi-boot/web/handler"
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
func (h *PermissionHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET /api/system/permission", h.page)
	register("POST /api/system/permission/create", h.create)
	register("POST /api/system/permission/update", h.update)
	register("POST /api/system/permission/delete", h.delete)
	register("POST /api/system/permission/set-status", h.setStatus)
}

func (h *PermissionHandler) page(w http.ResponseWriter, r *http.Request) {
	in := &view.PagePermissionsInput{
		PageInput: dto.PageInput{Page: httpx.QueryInt(r, "page", 1), PageSize: httpx.QueryInt(r, "pageSize", 10)},
		Keyword:   r.URL.Query().Get("keyword"),
		Type:      rbacenums.PermissionType(r.URL.Query().Get("type")),
		Status:    rbacenums.Status(r.URL.Query().Get("status")),
	}
	httpx.Handle(w, r, func(ctx context.Context) (dto.PageOutput[view.PermissionItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *PermissionHandler) create(w http.ResponseWriter, r *http.Request) {
	var in view.CreatePermissionInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	in.IdempotencyKey = httpx.IdempotencyKey(r)
	httpx.Handle(w, r, func(ctx context.Context) (*view.PermissionItem, error) {
		return h.createUC.Execute(ctx, &in)
	})
}

func (h *PermissionHandler) update(w http.ResponseWriter, r *http.Request) {
	var in view.UpdatePermissionInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.updateUC.Execute(ctx, &in)
	})
}

func (h *PermissionHandler) delete(w http.ResponseWriter, r *http.Request) {
	var in view.DeletePermissionInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.deleteUC.Execute(ctx, &in)
	})
}

func (h *PermissionHandler) setStatus(w http.ResponseWriter, r *http.Request) {
	var in view.SetPermissionStatusInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.setStatusUC.Execute(ctx, &in)
	})
}
