package repo

import (
	"context"
	"yomi-admin-backend/domains/rbac/pkg/shared/entity"
	"yomi-admin-backend/domains/rbac/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot/component/common/db/tx"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// 鉴权查询 SQL；用户 → 角色 → 权限组 → 权限 的链路用原生 SQL 收口，参数全部占位符
const (
	// sqlUserHasEnabledSuperAdmin 判断用户是否拥有启用态超管角色
	sqlUserHasEnabledSuperAdmin = `
SELECT 1
FROM t_rbac_user_role_rel ur
JOIN t_rbac_role r ON r.id = ur.role_id AND r.delete_time IS NULL
WHERE ur.user_id = ? AND r.code = ? AND r.status = ?
LIMIT 1`

	// sqlListSuperAdminUserIDs 列出拥有启用态超管角色的用户 ID
	sqlListSuperAdminUserIDs = `
SELECT DISTINCT ur.user_id
FROM t_rbac_user_role_rel ur
JOIN t_rbac_role r ON r.id = ur.role_id AND r.delete_time IS NULL
WHERE r.code = ? AND r.status = ?
ORDER BY ur.user_id`

	// sqlExistsRouteAccess 判断用户是否可通过启用角色 → 启用权限组 → 启用权限访问接口
	sqlExistsRouteAccess = `
SELECT 1
FROM t_rbac_user_role_rel ur
JOIN t_rbac_role r ON r.id = ur.role_id AND r.delete_time IS NULL
JOIN t_rbac_role_group_rel rg ON rg.role_id = r.id
JOIN t_rbac_permission_group g ON g.id = rg.group_id AND g.delete_time IS NULL
JOIN t_rbac_group_permission_rel gp ON gp.group_id = g.id
JOIN t_rbac_permission p ON p.id = gp.permission_id AND p.delete_time IS NULL
WHERE ur.user_id = ?
  AND r.status = ?
  AND g.status = ?
  AND p.status = ?
  AND p.permission_type = ?
  AND p.http_method = ?
  AND p.http_path = ?
LIMIT 1`

	// sqlListMenusByUserID 查询用户可见的启用菜单
	sqlListMenusByUserID = `
SELECT DISTINCT p.*
FROM t_rbac_user_role_rel ur
JOIN t_rbac_role r ON r.id = ur.role_id AND r.delete_time IS NULL
JOIN t_rbac_role_group_rel rg ON rg.role_id = r.id
JOIN t_rbac_permission_group g ON g.id = rg.group_id AND g.delete_time IS NULL
JOIN t_rbac_group_permission_rel gp ON gp.group_id = g.id
JOIN t_rbac_permission p ON p.id = gp.permission_id AND p.delete_time IS NULL
WHERE ur.user_id = ?
  AND r.status = ?
  AND g.status = ?
  AND p.status = ?
  AND p.permission_type = ?
ORDER BY p.id`

	// sqlListPermissionCodesByUserID 查询用户拥有的启用权限编码
	sqlListPermissionCodesByUserID = `
SELECT DISTINCT p.code
FROM t_rbac_user_role_rel ur
JOIN t_rbac_role r ON r.id = ur.role_id AND r.delete_time IS NULL
JOIN t_rbac_role_group_rel rg ON rg.role_id = r.id
JOIN t_rbac_permission_group g ON g.id = rg.group_id AND g.delete_time IS NULL
JOIN t_rbac_group_permission_rel gp ON gp.group_id = g.id
JOIN t_rbac_permission p ON p.id = gp.permission_id AND p.delete_time IS NULL
WHERE ur.user_id = ?
  AND r.status = ?
  AND g.status = ?
  AND p.status = ?
ORDER BY p.code`
)

// UserHasEnabledSuperAdmin 判断用户是否拥有启用态超管角色
func (r *RbacRepo) UserHasEnabledSuperAdmin(ctx context.Context, userID int64) (bool, error) {
	var matched int64
	if err := tx.Exec(ctx, r.DB).
		Raw(sqlUserHasEnabledSuperAdmin, userID, enums.RoleCodeSuperAdmin, enums.StatusEnabled).
		Scan(&matched).Error; err != nil {
		return false, errors.Wrap(err, "查询超管角色失败")
	}
	return matched > 0, nil
}

// ListUserIDsWithEnabledSuperAdmin 列出拥有启用态超管角色的用户 ID
func (r *RbacRepo) ListUserIDsWithEnabledSuperAdmin(ctx context.Context) ([]int64, error) {
	var ids []int64
	if err := tx.Exec(ctx, r.DB).
		Raw(sqlListSuperAdminUserIDs, enums.RoleCodeSuperAdmin, enums.StatusEnabled).
		Scan(&ids).Error; err != nil {
		return nil, errors.Wrap(err, "查询超管用户失败")
	}
	return ids, nil
}

// ExistsRouteAccess 判断用户是否可访问指定 HTTP 方法与路由模板
func (r *RbacRepo) ExistsRouteAccess(ctx context.Context, userID int64, method, route string) (bool, error) {
	var matched int64
	if err := tx.Exec(ctx, r.DB).
		Raw(sqlExistsRouteAccess, userID, enums.StatusEnabled, enums.StatusEnabled, enums.StatusEnabled, enums.PermissionTypeAPI, method, route).
		Scan(&matched).Error; err != nil {
		return false, errors.Wrap(err, "查询接口权限失败")
	}
	return matched > 0, nil
}

// ListMenusByUserID 列出用户可见的启用菜单
func (r *RbacRepo) ListMenusByUserID(ctx context.Context, userID int64) ([]*entity.Permission, error) {
	var rows []*permissionModel
	if err := tx.Exec(ctx, r.DB).
		Raw(sqlListMenusByUserID, userID, enums.StatusEnabled, enums.StatusEnabled, enums.StatusEnabled, enums.PermissionTypeMenu).
		Scan(&rows).Error; err != nil {
		return nil, errors.Wrap(err, "查询用户菜单失败")
	}
	items := make([]*entity.Permission, 0, len(rows))
	for _, row := range rows {
		items = append(items, toPermissionEntity(row))
	}
	return items, nil
}

// ListEnabledMenus 列出全部启用菜单
func (r *RbacRepo) ListEnabledMenus(ctx context.Context) ([]*entity.Permission, error) {
	var rows []*permissionModel
	if err := tx.Exec(ctx, r.DB).
		Model(&permissionModel{}).
		Where("permission_type = ? AND status = ?", enums.PermissionTypeMenu, enums.StatusEnabled).
		Order("id ASC").
		Find(&rows).Error; err != nil {
		return nil, errors.Wrap(err, "查询启用菜单失败")
	}
	items := make([]*entity.Permission, 0, len(rows))
	for _, row := range rows {
		items = append(items, toPermissionEntity(row))
	}
	return items, nil
}

// ListPermissionCodesByUserID 列出用户拥有的启用权限编码
func (r *RbacRepo) ListPermissionCodesByUserID(ctx context.Context, userID int64) ([]string, error) {
	var codes []string
	if err := tx.Exec(ctx, r.DB).
		Raw(sqlListPermissionCodesByUserID, userID, enums.StatusEnabled, enums.StatusEnabled, enums.StatusEnabled).
		Scan(&codes).Error; err != nil {
		return nil, errors.Wrap(err, "查询用户权限编码失败")
	}
	return codes, nil
}
