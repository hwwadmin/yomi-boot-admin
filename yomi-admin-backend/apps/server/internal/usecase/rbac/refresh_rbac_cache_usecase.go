package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"
)

// RefreshRbacCacheUsecase 鉴权缓存刷新编排
type RefreshRbacCacheUsecase struct {
	cache rbaccontract.RbacCacheService
}

// NewRefreshRbacCacheUsecase 创建鉴权缓存刷新用例
func NewRefreshRbacCacheUsecase(cache rbaccontract.RbacCacheService) *RefreshRbacCacheUsecase {
	return &RefreshRbacCacheUsecase{cache: cache}
}

// Execute 全量重建鉴权缓存
func (uc *RefreshRbacCacheUsecase) Execute(ctx context.Context) (*view.CacheRefreshOutput, error) {
	out, err := uc.cache.RefreshCache(ctx)
	if err != nil {
		return nil, err
	}
	return view.ToCacheRefreshOutput(out), nil
}
