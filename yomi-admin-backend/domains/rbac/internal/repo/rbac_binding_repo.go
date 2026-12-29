package repo

import (
	"context"
	"yomi-admin-backend/domains/rbac/pkg/shared/entity"
	"yomi-admin-backend/domains/rbac/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot/component/common/db/tx"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

const (
	// sqlListPermissionIDsByRoleID 查询角色所绑权限组的权限 ID（去重聚合，不看启停）
	sqlListPermissionIDsByRoleID = `
SELECT DISTINCT gp.permission_id
FROM t_rbac_role_group_rel rg
JOIN t_rbac_group_permission_rel gp ON gp.group_id = rg.group_id
JOIN t_rbac_permission p ON p.id = gp.permission_id AND p.delete_time IS NULL
WHERE rg.role_id = ?
ORDER BY gp.permission_id`

	// sqlListEffectivePermissionIDsByRoleID 查询角色实际生效的权限 ID（启用权限组下的启用权限）
	sqlListEffectivePermissionIDsByRoleID = `
SELECT DISTINCT gp.permission_id
FROM t_rbac_role_group_rel rg
JOIN t_rbac_permission_group g ON g.id = rg.group_id AND g.delete_time IS NULL
JOIN t_rbac_group_permission_rel gp ON gp.group_id = g.id
JOIN t_rbac_permission p ON p.id = gp.permission_id AND p.delete_time IS NULL
WHERE rg.role_id = ?
  AND g.status = ?
  AND p.status = ?
ORDER BY gp.permission_id`
)

// ListGroupIDsByRoleID 列出角色已绑权限组 ID
func (r *RbacRepo) ListGroupIDsByRoleID(ctx context.Context, roleID int64) ([]int64, error) {
	var ids []int64
	if err := tx.Exec(ctx, r.DB).
		Model(&roleGroupRelModel{}).
		Where("role_id = ?", roleID).
		Order("group_id ASC").
		Pluck("group_id", &ids).Error; err != nil {
		return nil, errors.Wrap(err, "查询角色权限组失败")
	}
	return ids, nil
}

// CountUserRolesByRoleID 统计绑定了角色的用户数
func (r *RbacRepo) CountUserRolesByRoleID(ctx context.Context, roleID int64) (int64, error) {
	var total int64
	if err := tx.Exec(ctx, r.DB).
		Model(&userRoleRelModel{}).
		Where("role_id = ?", roleID).
		Count(&total).Error; err != nil {
		return 0, errors.Wrap(err, "统计角色用户绑定失败")
	}
	return total, nil
}

// DeleteUserRolesByUserID 硬删除用户全部角色关系
func (r *RbacRepo) DeleteUserRolesByUserID(ctx context.Context, userID int64) error {
	if err := tx.Exec(ctx, r.DB).
		Unscoped().
		Where("user_id = ?", userID).
		Delete(&userRoleRelModel{}).Error; err != nil {
		return errors.Wrap(err, "清理用户角色失败")
	}
	return nil
}

// ReplaceRoleGroups 覆盖角色权限组绑定
func (r *RbacRepo) ReplaceRoleGroups(ctx context.Context, roleID int64, rels []*entity.RoleGroupRel, operatorID int64) error {
	if err := tx.Exec(ctx, r.DB).
		Unscoped().
		Where("role_id = ?", roleID).
		Delete(&roleGroupRelModel{}).Error; err != nil {
		return errors.Wrap(err, "清理角色权限组失败")
	}
	if len(rels) == 0 {
		return nil
	}
	if err := r.CreateInBatches(ctx, toRoleGroupRelModels(rels, operatorID), 100); err != nil {
		return errors.Wrap(err, "写入角色权限组失败")
	}
	return nil
}

// ListPermissionIDsByRoleID 列出角色所绑权限组的权限 ID（去重聚合）
func (r *RbacRepo) ListPermissionIDsByRoleID(ctx context.Context, roleID int64) ([]int64, error) {
	var ids []int64
	if err := tx.Exec(ctx, r.DB).
		Raw(sqlListPermissionIDsByRoleID, roleID).
		Scan(&ids).Error; err != nil {
		return nil, errors.Wrap(err, "查询角色聚合权限失败")
	}
	return ids, nil
}

// ListEffectivePermissionIDsByRoleID 列出角色实际生效的权限 ID（启用权限组下的启用权限）
func (r *RbacRepo) ListEffectivePermissionIDsByRoleID(ctx context.Context, roleID int64) ([]int64, error) {
	var ids []int64
	if err := tx.Exec(ctx, r.DB).
		Raw(sqlListEffectivePermissionIDsByRoleID, roleID, enums.StatusEnabled, enums.StatusEnabled).
		Scan(&ids).Error; err != nil {
		return nil, errors.Wrap(err, "查询角色生效权限失败")
	}
	return ids, nil
}

// DeleteRoleGroupsByRoleID 硬删除角色全部权限组关系
func (r *RbacRepo) DeleteRoleGroupsByRoleID(ctx context.Context, roleID int64) error {
	if err := tx.Exec(ctx, r.DB).
		Unscoped().
		Where("role_id = ?", roleID).
		Delete(&roleGroupRelModel{}).Error; err != nil {
		return errors.Wrap(err, "清理角色权限组失败")
	}
	return nil
}

// CountRoleGroupsByGroupID 统计绑定了权限组的角色数
func (r *RbacRepo) CountRoleGroupsByGroupID(ctx context.Context, groupID int64) (int64, error) {
	var total int64
	if err := tx.Exec(ctx, r.DB).
		Model(&roleGroupRelModel{}).
		Where("group_id = ?", groupID).
		Count(&total).Error; err != nil {
		return 0, errors.Wrap(err, "统计权限组角色绑定失败")
	}
	return total, nil
}

// ListPermissionIDsByGroupID 列出权限组已绑权限 ID
func (r *RbacRepo) ListPermissionIDsByGroupID(ctx context.Context, groupID int64) ([]int64, error) {
	var ids []int64
	if err := tx.Exec(ctx, r.DB).
		Model(&groupPermissionRelModel{}).
		Where("group_id = ?", groupID).
		Order("permission_id ASC").
		Pluck("permission_id", &ids).Error; err != nil {
		return nil, errors.Wrap(err, "查询权限组权限失败")
	}
	return ids, nil
}

// ReplaceGroupPermissions 覆盖权限组权限绑定
func (r *RbacRepo) ReplaceGroupPermissions(ctx context.Context, groupID int64, rels []*entity.GroupPermissionRel, operatorID int64) error {
	if err := tx.Exec(ctx, r.DB).
		Unscoped().
		Where("group_id = ?", groupID).
		Delete(&groupPermissionRelModel{}).Error; err != nil {
		return errors.Wrap(err, "清理权限组权限失败")
	}
	if len(rels) == 0 {
		return nil
	}
	if err := r.CreateInBatches(ctx, toGroupPermissionRelModels(rels, operatorID), 100); err != nil {
		return errors.Wrap(err, "写入权限组权限失败")
	}
	return nil
}

// DeleteGroupPermissionsByGroupID 硬删除权限组全部权限关系
func (r *RbacRepo) DeleteGroupPermissionsByGroupID(ctx context.Context, groupID int64) error {
	if err := tx.Exec(ctx, r.DB).
		Unscoped().
		Where("group_id = ?", groupID).
		Delete(&groupPermissionRelModel{}).Error; err != nil {
		return errors.Wrap(err, "清理权限组权限失败")
	}
	return nil
}

// DeleteGroupPermissionsByPermissionID 硬删除权限被权限组引用的全部关系
func (r *RbacRepo) DeleteGroupPermissionsByPermissionID(ctx context.Context, permissionID int64) error {
	if err := tx.Exec(ctx, r.DB).
		Unscoped().
		Where("permission_id = ?", permissionID).
		Delete(&groupPermissionRelModel{}).Error; err != nil {
		return errors.Wrap(err, "清理权限的权限组关系失败")
	}
	return nil
}

// ListRoleIDsByUserID 列出用户已绑角色 ID
func (r *RbacRepo) ListRoleIDsByUserID(ctx context.Context, userID int64) ([]int64, error) {
	var ids []int64
	if err := tx.Exec(ctx, r.DB).
		Model(&userRoleRelModel{}).
		Where("user_id = ?", userID).
		Order("role_id ASC").
		Pluck("role_id", &ids).Error; err != nil {
		return nil, errors.Wrap(err, "查询用户角色失败")
	}
	return ids, nil
}

// ListUserIDsByRoleID 列出角色已绑用户 ID
func (r *RbacRepo) ListUserIDsByRoleID(ctx context.Context, roleID int64) ([]int64, error) {
	var ids []int64
	if err := tx.Exec(ctx, r.DB).
		Model(&userRoleRelModel{}).
		Where("role_id = ?", roleID).
		Order("user_id ASC").
		Pluck("user_id", &ids).Error; err != nil {
		return nil, errors.Wrap(err, "查询角色用户失败")
	}
	return ids, nil
}

// ListRolesByUserIDs 按用户批量查询已绑角色
func (r *RbacRepo) ListRolesByUserIDs(ctx context.Context, userIDs []int64) (map[int64][]*entity.Role, error) {
	result := make(map[int64][]*entity.Role, len(userIDs))
	if len(userIDs) == 0 {
		return result, nil
	}

	type relationRow struct {
		UserID int64 `gorm:"column:user_id"`
		RoleID int64 `gorm:"column:role_id"`
	}
	var relations []relationRow
	if err := tx.Exec(ctx, r.DB).
		Model(&userRoleRelModel{}).
		Select("user_id, role_id").
		Where("user_id IN ?", userIDs).
		Order("user_id ASC, role_id ASC").
		Find(&relations).Error; err != nil {
		return nil, errors.Wrap(err, "查询用户角色关系失败")
	}

	roleIDs := make([]int64, 0, len(relations))
	for _, relation := range relations {
		roleIDs = append(roleIDs, relation.RoleID)
	}
	roles, err := r.FindRolesByIDs(ctx, uniqueInt64s(roleIDs))
	if err != nil {
		return nil, err
	}
	roleByID := make(map[int64]*entity.Role, len(roles))
	for _, role := range roles {
		roleByID[role.ID] = role
	}
	for _, relation := range relations {
		if role := roleByID[relation.RoleID]; role != nil {
			result[relation.UserID] = append(result[relation.UserID], role)
		}
	}
	return result, nil
}

// ReplaceUserRoles 覆盖用户角色绑定
func (r *RbacRepo) ReplaceUserRoles(ctx context.Context, userID int64, rels []*entity.UserRoleRel, operatorID int64) error {
	if err := tx.Exec(ctx, r.DB).
		Unscoped().
		Where("user_id = ?", userID).
		Delete(&userRoleRelModel{}).Error; err != nil {
		return errors.Wrap(err, "清理用户角色失败")
	}
	if len(rels) == 0 {
		return nil
	}
	if err := r.CreateInBatches(ctx, toUserRoleRelModels(rels, operatorID), 100); err != nil {
		return errors.Wrap(err, "写入用户角色失败")
	}
	return nil
}

// uniqueInt64s 按首次出现顺序去重
func uniqueInt64s(ids []int64) []int64 {
	if len(ids) == 0 {
		return nil
	}
	seen := make(map[int64]struct{}, len(ids))
	out := make([]int64, 0, len(ids))
	for _, id := range ids {
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		out = append(out, id)
	}
	return out
}
