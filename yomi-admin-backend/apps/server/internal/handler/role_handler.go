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

// RoleHandler 角色管理路由
type RoleHandler struct {
	pageUC       *rbacusecase.PageRolesUsecase
	getUC        *rbacusecase.GetRoleUsecase
	createUC     *rbacusecase.CreateRoleUsecase
	updateUC     *rbacusecase.UpdateRoleUsecase
	deleteUC     *rbacusecase.DeleteRoleUsecase
	setStatusUC  *rbacusecase.SetRoleStatusUsecase
	bindGroupsUC *rbacusecase.BindRoleGroupsUsecase
}

// RoleHandlerDeps 角色管理 Handler 依赖
type RoleHandlerDeps struct {
	Page       *rbacusecase.PageRolesUsecase
	Get        *rbacusecase.GetRoleUsecase
	Create     *rbacusecase.CreateRoleUsecase
	Update     *rbacusecase.UpdateRoleUsecase
	Delete     *rbacusecase.DeleteRoleUsecase
	SetStatus  *rbacusecase.SetRoleStatusUsecase
	BindGroups *rbacusecase.BindRoleGroupsUsecase
}

// NewRoleHandler 创建角色 Handler
func NewRoleHandler(deps RoleHandlerDeps) *RoleHandler {
	return &RoleHandler{
		pageUC:       deps.Page,
		getUC:        deps.Get,
		createUC:     deps.Create,
		updateUC:     deps.Update,
		deleteUC:     deps.Delete,
		setStatusUC:  deps.SetStatus,
		bindGroupsUC: deps.BindGroups,
	}
}

// Routes 注册角色管理路由
func (h *RoleHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET /api/system/role", h.page)
	register("GET /api/system/role/detail", h.get)
	register("POST /api/system/role/create", h.create)
	register("POST /api/system/role/update", h.update)
	register("POST /api/system/role/delete", h.delete)
	register("POST /api/system/role/set-status", h.setStatus)
	register("POST /api/system/role/bind-group", h.bindGroups)
}

func (h *RoleHandler) page(w http.ResponseWriter, r *http.Request) {
	in := &view.PageRolesInput{
		PageInput: dto.PageInput{Page: httpx.QueryInt(r, "page", 1), PageSize: httpx.QueryInt(r, "pageSize", 10)},
		Keyword:   r.URL.Query().Get("keyword"),
		Status:    rbacenums.Status(r.URL.Query().Get("status")),
	}
	httpx.Handle(w, r, func(ctx context.Context) (dto.PageOutput[view.RoleItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *RoleHandler) get(w http.ResponseWriter, r *http.Request) {
	id, ok := httpx.QueryID(w, r, "id")
	if !ok {
		return
	}
	httpx.Handle(w, r, func(ctx context.Context) (*view.RoleDetailOutput, error) {
		return h.getUC.Execute(ctx, id)
	})
}

func (h *RoleHandler) create(w http.ResponseWriter, r *http.Request) {
	var in view.CreateRoleInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	in.IdempotencyKey = httpx.IdempotencyKey(r)
	httpx.Handle(w, r, func(ctx context.Context) (*view.RoleItem, error) {
		return h.createUC.Execute(ctx, &in)
	})
}

func (h *RoleHandler) update(w http.ResponseWriter, r *http.Request) {
	var in view.UpdateRoleInput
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

func (h *RoleHandler) delete(w http.ResponseWriter, r *http.Request) {
	var in view.DeleteRoleInput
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

func (h *RoleHandler) setStatus(w http.ResponseWriter, r *http.Request) {
	var in view.SetRoleStatusInput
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

func (h *RoleHandler) bindGroups(w http.ResponseWriter, r *http.Request) {
	var in view.BindRoleGroupsInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.bindGroupsUC.Execute(ctx, &in)
	})
}
