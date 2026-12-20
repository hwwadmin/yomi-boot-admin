package auth

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"
	"yomi-admin-backend/domains/rbac/service_contract"

	userentity "yomi-admin-backend/domains/user/pkg/shared/entity"
)

// buildIdentityView 聚合用户资料、角色、权限编码与菜单
func buildIdentityView(ctx context.Context, user *userentity.User, auth service_contract.RbacAuthService) (*view.IdentityView, error) {
	permissions, err := auth.ListPermissionCodes(ctx, user.ID)
	if err != nil {
		return nil, err
	}

	roles, err := auth.ListRoles(ctx, user.ID)
	if err != nil {
		return nil, err
	}

	menus, err := auth.ListMenus(ctx, user.ID)
	if err != nil {
		return nil, err
	}

	return view.NewIdentityView(user, roles, permissions, menus), nil
}
