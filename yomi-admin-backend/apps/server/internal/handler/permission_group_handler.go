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
func (h *PermissionGroupHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET /api/system/permission-group", h.page)
	register("GET /api/system/permission-group/detail", h.get)
	register("POST /api/system/permission-group/create", h.create)
	register("POST /api/system/permission-group/update", h.update)
	register("POST /api/system/permission-group/delete", h.delete)
	register("POST /api/system/permission-group/set-status", h.setStatus)
	register("POST /api/system/permission-group/bind-permission", h.bindPermissions)
}

func (h *PermissionGroupHandler) page(w http.ResponseWriter, r *http.Request) {
	in := &view.PagePermissionGroupsInput{
		PageInput: dto.PageInput{Page: httpx.QueryInt(r, "page", 1), PageSize: httpx.QueryInt(r, "pageSize", 10)},
		Keyword:   r.URL.Query().Get("keyword"),
		Status:    rbacenums.Status(r.URL.Query().Get("status")),
	}
	httpx.Handle(w, r, func(ctx context.Context) (dto.PageOutput[view.PermissionGroupItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *PermissionGroupHandler) get(w http.ResponseWriter, r *http.Request) {
	id, ok := httpx.QueryID(w, r, "id")
	if !ok {
		return
	}
	httpx.Handle(w, r, func(ctx context.Context) (*view.PermissionGroupDetailOutput, error) {
		return h.getUC.Execute(ctx, id)
	})
}

func (h *PermissionGroupHandler) create(w http.ResponseWriter, r *http.Request) {
	var in view.CreatePermissionGroupInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	in.IdempotencyKey = httpx.IdempotencyKey(r)
	httpx.Handle(w, r, func(ctx context.Context) (*view.PermissionGroupItem, error) {
		return h.createUC.Execute(ctx, &in)
	})
}

func (h *PermissionGroupHandler) update(w http.ResponseWriter, r *http.Request) {
	var in view.UpdatePermissionGroupInput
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

func (h *PermissionGroupHandler) delete(w http.ResponseWriter, r *http.Request) {
	var in view.DeletePermissionGroupInput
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

func (h *PermissionGroupHandler) setStatus(w http.ResponseWriter, r *http.Request) {
	var in view.SetPermissionGroupStatusInput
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

func (h *PermissionGroupHandler) bindPermissions(w http.ResponseWriter, r *http.Request) {
	var in view.BindGroupPermissionsInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.bindPermissionsUC.Execute(ctx, &in)
	})
}
