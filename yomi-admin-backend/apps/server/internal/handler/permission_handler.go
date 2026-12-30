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
)

// PermissionHandler 权限目录管理路由
type PermissionHandler struct {
	deps PermissionHandlerDeps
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
	return &PermissionHandler{deps: deps}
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
	query := r.URL.Query()
	in := &view.PagePermissionsInput{
		PageInput: httpx.QueryPage(query),
		Keyword:   query.Get("keyword"),
		Type:      rbacenums.PermissionType(query.Get("type")),
		Status:    rbacenums.Status(query.Get("status")),
	}
	httpx.Handle(w, r, func(ctx context.Context) (dto.PageOutput[view.PermissionItem], error) {
		return h.deps.Page.Execute(ctx, in)
	})
}

func (h *PermissionHandler) create(w http.ResponseWriter, r *http.Request) {
	var in view.CreatePermissionInput
	opID, ok := httpx.BindJSONWithOperator(w, r, &in)
	if !ok {
		return
	}
	in.OperatorID = opID
	in.IdempotencyKey = httpx.IdempotencyKey(r)
	httpx.Handle(w, r, func(ctx context.Context) (*view.PermissionItem, error) {
		return h.deps.Create.Execute(ctx, &in)
	})
}

func (h *PermissionHandler) update(w http.ResponseWriter, r *http.Request) {
	var in view.UpdatePermissionInput
	opID, ok := httpx.BindJSONWithOperator(w, r, &in)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.deps.Update.Execute(ctx, &in)
	})
}

func (h *PermissionHandler) delete(w http.ResponseWriter, r *http.Request) {
	var in view.DeletePermissionInput
	opID, ok := httpx.BindJSONWithOperator(w, r, &in)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.deps.Delete.Execute(ctx, &in)
	})
}

func (h *PermissionHandler) setStatus(w http.ResponseWriter, r *http.Request) {
	var in view.SetPermissionStatusInput
	opID, ok := httpx.BindJSONWithOperator(w, r, &in)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.deps.SetStatus.Execute(ctx, &in)
	})
}
