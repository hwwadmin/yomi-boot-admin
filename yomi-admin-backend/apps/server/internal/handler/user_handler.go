// Package handler 入口适配层：HTTP 路由
package handler

import (
	"context"
	"net/http"

	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	rbacusecase "yomi-admin-backend/apps/server/internal/usecase/rbac"
	userusecase "yomi-admin-backend/apps/server/internal/usecase/user"

	userenums "yomi-admin-backend/domains/user/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	corehandler "github.com/hwwadmin/yomi-boot/web/handler"
	"github.com/hwwadmin/yomi-boot/web/httputil"
)

// UserHandler 系统用户路由
type UserHandler struct {
	pageUC      *userusecase.PageUsersUsecase
	createUC    *userusecase.CreateUserUsecase
	updateUC    *userusecase.UpdateUserUsecase
	deleteUC    *userusecase.DeleteUserUsecase
	resetPwdUC  *userusecase.ResetUserPasswordUsecase
	getRolesUC  *rbacusecase.GetUserRolesUsecase
	bindRolesUC *rbacusecase.BindUserRolesUsecase
}

// UserHandlerDeps 系统用户 Handler 依赖
type UserHandlerDeps struct {
	Page          *userusecase.PageUsersUsecase
	Create        *userusecase.CreateUserUsecase
	Update        *userusecase.UpdateUserUsecase
	Delete        *userusecase.DeleteUserUsecase
	ResetPassword *userusecase.ResetUserPasswordUsecase
	GetRoles      *rbacusecase.GetUserRolesUsecase
	BindRoles     *rbacusecase.BindUserRolesUsecase
}

// NewUserHandler 创建系统用户 Handler
func NewUserHandler(deps UserHandlerDeps) *UserHandler {
	return &UserHandler{
		pageUC:      deps.Page,
		createUC:    deps.Create,
		updateUC:    deps.Update,
		deleteUC:    deps.Delete,
		resetPwdUC:  deps.ResetPassword,
		getRolesUC:  deps.GetRoles,
		bindRolesUC: deps.BindRoles,
	}
}

// Routes 注册系统用户路由
func (h *UserHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET /api/system/user", h.page)
	register("POST /api/system/user/create", h.create)
	register("POST /api/system/user/update", h.update)
	register("POST /api/system/user/delete", h.delete)
	register("POST /api/system/user/reset-password", h.resetPassword)
	register("GET /api/system/user/role", h.getRoles)
	register("POST /api/system/user/bind-role", h.bindRoles)
}

func (h *UserHandler) page(w http.ResponseWriter, r *http.Request) {
	in := &view.PageUsersInput{
		PageInput: dto.PageInput{Page: httpx.QueryInt(r, "page", 1), PageSize: httpx.QueryInt(r, "pageSize", 10)},
		Keyword:   r.URL.Query().Get("keyword"),
		Username:  r.URL.Query().Get("username"),
		RoleID:    dto.JSONInt64(httpx.QueryInt64(r, "roleId", 0)),
		Status:    userenums.UserStatus(r.URL.Query().Get("status")),
	}
	httpx.Handle(w, r, func(ctx context.Context) (dto.PageOutput[view.UserItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *UserHandler) create(w http.ResponseWriter, r *http.Request) {
	var in view.CreateUserInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	in.IdempotencyKey = httpx.IdempotencyKey(r)
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.createUC.Execute(ctx, &in)
	})
}

func (h *UserHandler) update(w http.ResponseWriter, r *http.Request) {
	var in view.UpdateUserInput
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

func (h *UserHandler) delete(w http.ResponseWriter, r *http.Request) {
	var in view.DeleteUserInput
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

func (h *UserHandler) resetPassword(w http.ResponseWriter, r *http.Request) {
	var in view.ResetUserPasswordInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	clientIP := httputil.ClientIP(r)
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.resetPwdUC.Execute(ctx, &in, clientIP)
	})
}

func (h *UserHandler) getRoles(w http.ResponseWriter, r *http.Request) {
	userID, ok := httpx.QueryID(w, r, "userId")
	if !ok {
		return
	}
	httpx.Handle(w, r, func(ctx context.Context) (*view.UserRolesOutput, error) {
		return h.getRolesUC.Execute(ctx, userID)
	})
}

func (h *UserHandler) bindRoles(w http.ResponseWriter, r *http.Request) {
	var in view.BindUserRolesInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.bindRolesUC.Execute(ctx, &in)
	})
}
