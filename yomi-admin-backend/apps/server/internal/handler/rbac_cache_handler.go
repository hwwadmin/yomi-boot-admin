// Package handler 入口适配层：HTTP 路由与插件消费回调
package handler

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	rbacusecase "yomi-admin-backend/apps/server/internal/usecase/rbac"

	"github.com/gin-gonic/gin"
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
func (h *RbacCacheHandler) Routes(router *gin.RouterGroup) {
	router.POST("/api/system/rbac-cache/refresh", h.refresh)
}

func (h *RbacCacheHandler) refresh(c *gin.Context) {
	httpx.Handle(c, func(ctx context.Context) (*view.CacheRefreshOutput, error) {
		return h.refreshUC.Execute(ctx)
	})
}
