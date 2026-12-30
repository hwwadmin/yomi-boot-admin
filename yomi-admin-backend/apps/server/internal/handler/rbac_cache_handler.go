// Package handler 入口适配层：HTTP 路由
package handler

import (
	"context"
	"net/http"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	rbacusecase "yomi-admin-backend/apps/server/internal/usecase/rbac"
)

// RbacCacheHandler 鉴权缓存维护路由
type RbacCacheHandler struct {
	refreshUC *rbacusecase.RefreshRbacCacheUsecase
}

// NewRbacCacheHandler 创建鉴权缓存 Handler
func NewRbacCacheHandler(refreshUC *rbacusecase.RefreshRbacCacheUsecase) *RbacCacheHandler {
	return &RbacCacheHandler{refreshUC: refreshUC}
}

// Routes 注册鉴权缓存维护路由
func (h *RbacCacheHandler) Routes(register func(string, http.HandlerFunc)) {
	register("POST /api/system/rbac-cache/refresh", h.refresh)
}

func (h *RbacCacheHandler) refresh(w http.ResponseWriter, r *http.Request) {
	httpx.Handle(w, r, func(ctx context.Context) (*view.CacheRefreshOutput, error) {
		return h.refreshUC.Execute(ctx)
	})
}
