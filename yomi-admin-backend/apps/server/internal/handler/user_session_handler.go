// Package handler 入口适配层：HTTP 路由
package handler

import (
	"context"
	"net/http"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	userusecase "yomi-admin-backend/apps/server/internal/usecase/user"

	corehandler "github.com/hwwadmin/yomi-boot/web/handler"
)

// UserSessionHandler 用户在线会话路由
type UserSessionHandler struct {
	listUC      *userusecase.ListUserSessionsUsecase
	revokeUC    *userusecase.RevokeUserSessionUsecase
	revokeAllUC *userusecase.RevokeUserSessionsUsecase
}

// NewUserSessionHandler 创建用户会话 Handler
func NewUserSessionHandler(
	listUC *userusecase.ListUserSessionsUsecase,
	revokeUC *userusecase.RevokeUserSessionUsecase,
	revokeAllUC *userusecase.RevokeUserSessionsUsecase,
) *UserSessionHandler {
	return &UserSessionHandler{listUC: listUC, revokeUC: revokeUC, revokeAllUC: revokeAllUC}
}

// Routes 注册用户会话路由
func (h *UserSessionHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET /api/system/user/session", h.list)
	register("POST /api/system/user/session/revoke", h.revoke)
	register("POST /api/system/user/session/revoke-all", h.revokeAll)
}

func (h *UserSessionHandler) list(w http.ResponseWriter, r *http.Request) {
	userID, ok := httpx.QueryID(w, r, "userId")
	if !ok {
		return
	}
	httpx.Handle(w, r, func(ctx context.Context) ([]view.UserSessionItem, error) {
		return h.listUC.Execute(ctx, userID)
	})
}

func (h *UserSessionHandler) revoke(w http.ResponseWriter, r *http.Request) {
	var in view.RevokeUserSessionInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.revokeUC.Execute(ctx, &in)
	})
}

func (h *UserSessionHandler) revokeAll(w http.ResponseWriter, r *http.Request) {
	var in view.RevokeUserSessionsInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.revokeAllUC.Execute(ctx, &in)
	})
}
