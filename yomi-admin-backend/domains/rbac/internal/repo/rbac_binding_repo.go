package repo

import (
	"context"
	"slices"
	"strings"
	"time"
	"yomi-admin-backend/domains/rbac/pkg/shared/entity"
	"yomi-admin-backend/domains/rbac/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot-infra/database/sqlkit"
	"github.com/hwwadmin/yomi-boot-infra/database/tx"
	"github.com/hwwadmin/yomi-boot-infra/types/ptrutil"
	"github.com/hwwadmin/yomi-boot/errs"
)

const (
	// 角色详情包含未启用的组和权限，实际鉴权只计算已启用的组和权限。
	sqlListPermissionIDsByRoleID = `
SELECT DISTINCT gp.permission_id
FROM t_rbac_role_group_rel rg
JOIN t_rbac_group_permission_rel gp ON gp.group_id = rg.group_id AND gp.delete_time IS NULL
JOIN t_rbac_permission p ON p.id = gp.permission_id AND p.delete_time IS NULL
WHERE rg.role_id = ? AND rg.delete_time IS NULL
ORDER BY gp.permission_id`

	sqlListEffectivePermissionIDsByRoleID = `
SELECT DISTINCT gp.permission_id
FROM t_rbac_role_group_rel rg
JOIN t_rbac_permission_group g ON g.id = rg.group_id AND g.delete_time IS NULL
JOIN t_rbac_group_permission_rel gp ON gp.group_id = g.id AND gp.delete_time IS NULL
JOIN t_rbac_permission p ON p.id = gp.permission_id AND p.delete_time IS NULL
WHERE rg.role_id = ? AND rg.delete_time IS NULL
  AND g.status = ?
  AND p.status = ?
ORDER BY gp.permission_id`
)

func (r *RbacRepo) ListGroupIDsByRoleID(ctx context.Context, roleID int64) ([]int64, error) {
	const query = "SELECT group_id FROM t_rbac_role_group_rel WHERE role_id = ? AND delete_time IS NULL ORDER BY group_id"
	ids, err := sqlkit.ScanMany(ctx, r.db, sqlkit.Scalar[int64], query, roleID)
	return ids, errs.Wrap(err, "查询角色权限组失败")
}

func (r *RbacRepo) CountUserRolesByRoleID(ctx context.Context, roleID int64) (int64, error) {
	const query = "SELECT COUNT(*) FROM t_rbac_user_role_rel WHERE role_id = ? AND delete_time IS NULL"
	count, _, err := sqlkit.ScanOne(ctx, r.db, sqlkit.Scalar[int64], query, roleID)
	return count, errs.Wrap(err, "统计角色用户绑定失败")
}

func (r *RbacRepo) DeleteUserRolesByUserID(ctx context.Context, userID int64) error {
	_, err := sqlkit.Exec(ctx, r.db, "DELETE FROM t_rbac_user_role_rel WHERE user_id = ?", userID)
	return errs.Wrap(err, "清理用户角色失败")
}

func (r *RbacRepo) ListPermissionIDsByRoleID(ctx context.Context, roleID int64) ([]int64, error) {
	ids, err := sqlkit.ScanMany(ctx, r.db, sqlkit.Scalar[int64], sqlListPermissionIDsByRoleID, roleID)
	return ids, errs.Wrap(err, "查询角色聚合权限失败")
}

func (r *RbacRepo) ListEffectivePermissionIDsByRoleID(ctx context.Context, roleID int64) ([]int64, error) {
	ids, err := sqlkit.ScanMany(ctx, r.db, sqlkit.Scalar[int64], sqlListEffectivePermissionIDsByRoleID, roleID, enums.StatusEnabled, enums.StatusEnabled)
	return ids, errs.Wrap(err, "查询角色生效权限失败")
}

func (r *RbacRepo) DeleteRoleGroupsByRoleID(ctx context.Context, roleID int64) error {
	_, err := sqlkit.Exec(ctx, r.db, "DELETE FROM t_rbac_role_group_rel WHERE role_id = ?", roleID)
	return errs.Wrap(err, "清理角色权限组失败")
}

func (r *RbacRepo) CountRoleGroupsByGroupID(ctx context.Context, groupID int64) (int64, error) {
	const query = "SELECT COUNT(*) FROM t_rbac_role_group_rel WHERE group_id = ? AND delete_time IS NULL"
	count, _, err := sqlkit.ScanOne(ctx, r.db, sqlkit.Scalar[int64], query, groupID)
	return count, errs.Wrap(err, "统计权限组角色绑定失败")
}

func (r *RbacRepo) ListPermissionIDsByGroupID(ctx context.Context, groupID int64) ([]int64, error) {
	const query = `SELECT permission_id FROM t_rbac_group_permission_rel
        WHERE group_id = ? AND delete_time IS NULL ORDER BY permission_id`
	ids, err := sqlkit.ScanMany(ctx, r.db, sqlkit.Scalar[int64], query, groupID)
	return ids, errs.Wrap(err, "查询权限组权限失败")
}

func (r *RbacRepo) DeleteGroupPermissionsByGroupID(ctx context.Context, groupID int64) error {
	const query = "DELETE FROM t_rbac_group_permission_rel WHERE group_id = ?"
	_, err := sqlkit.Exec(ctx, r.db, query, groupID)
	return errs.Wrap(err, "清理权限组权限失败")
}

func (r *RbacRepo) DeleteGroupPermissionsByPermissionID(ctx context.Context, permissionID int64) error {
	const query = "DELETE FROM t_rbac_group_permission_rel WHERE permission_id = ?"
	_, err := sqlkit.Exec(ctx, r.db, query, permissionID)
	return errs.Wrap(err, "清理权限的权限组关系失败")
}

func (r *RbacRepo) ListRoleIDsByUserID(ctx context.Context, userID int64) ([]int64, error) {
	const query = "SELECT role_id FROM t_rbac_user_role_rel WHERE user_id = ? AND delete_time IS NULL ORDER BY role_id"
	ids, err := sqlkit.ScanMany(ctx, r.db, sqlkit.Scalar[int64], query, userID)
	return ids, errs.Wrap(err, "查询用户角色失败")
}

func (r *RbacRepo) ListUserIDsByRoleID(ctx context.Context, roleID int64) ([]int64, error) {
	const query = "SELECT user_id FROM t_rbac_user_role_rel WHERE role_id = ? AND delete_time IS NULL ORDER BY user_id"
	ids, err := sqlkit.ScanMany(ctx, r.db, sqlkit.Scalar[int64], query, roleID)
	return ids, errs.Wrap(err, "查询角色用户失败")
}

type binding struct{ owner, target int64 }

func scanBinding(row sqlkit.Scanner) (binding, error) {
	var b binding
	err := row.Scan(&b.owner, &b.target)
	return b, err
}

func (r *RbacRepo) ListRolesByUserIDs(ctx context.Context, userIDs []int64) (map[int64][]*entity.Role, error) {
	const query = "SELECT user_id, role_id FROM t_rbac_user_role_rel WHERE delete_time IS NULL AND user_id IN"
	result := make(map[int64][]*entity.Role, len(userIDs))
	relations, err := sqlkit.ByIDs(ctx, r.db, scanBinding, query, " ORDER BY user_id, role_id", userIDs)
	if err != nil {
		return nil, errs.Wrap(err, "查询用户角色关系失败")
	}

	roleIDs := make([]int64, 0, len(relations))
	for _, rel := range relations {
		roleIDs = append(roleIDs, rel.target)
	}
	roles, err := r.FindRolesByIDs(ctx, roleIDs)
	if err != nil {
		return nil, err
	}
	roleByID := make(map[int64]*entity.Role, len(roles))
	for _, role := range roles {
		roleByID[role.ID] = role
	}
	for _, rel := range relations {
		if role := roleByID[rel.target]; role != nil {
			result[rel.owner] = append(result[rel.owner], role)
		}
	}
	return result, nil
}

func (r *RbacRepo) ReplaceUserRoles(ctx context.Context, userID int64, rels []*entity.UserRoleRel, operatorID int64) error {
	const insert = "INSERT INTO t_rbac_user_role_rel (id, user_id, role_id, create_time, create_by, update_time, update_by) VALUES "
	return replaceBindings(ctx, r, userID, operatorID, r.DeleteUserRolesByUserID, insert, rels,
		func(v *entity.UserRoleRel) (int64, int64, int64) { return v.ID, v.UserID, v.RoleID })
}

func (r *RbacRepo) ReplaceRoleGroups(ctx context.Context, roleID int64, rels []*entity.RoleGroupRel, operatorID int64) error {
	const insert = "INSERT INTO t_rbac_role_group_rel (id, role_id, group_id, create_time, create_by, update_time, update_by) VALUES "
	return replaceBindings(ctx, r, roleID, operatorID, r.DeleteRoleGroupsByRoleID, insert, rels,
		func(v *entity.RoleGroupRel) (int64, int64, int64) { return v.ID, v.RoleID, v.GroupID })
}

func (r *RbacRepo) ReplaceGroupPermissions(ctx context.Context, groupID int64, rels []*entity.GroupPermissionRel, operatorID int64) error {
	const insert = "INSERT INTO t_rbac_group_permission_rel (id, group_id, permission_id, create_time, create_by, update_time, update_by) VALUES "
	return replaceBindings(ctx, r, groupID, operatorID, r.DeleteGroupPermissionsByGroupID, insert, rels,
		func(v *entity.GroupPermissionRel) (int64, int64, int64) { return v.ID, v.GroupID, v.PermissionID })
}

// 清理与分批写入复用用例事务。单独调用时也保证任一批失败不会留下部分绑定。
func replaceBindings[T any](ctx context.Context, r *RbacRepo, owner, operatorID int64,
	clearBindings func(context.Context, int64) error, insert string, rels []*T, keys func(*T) (int64, int64, int64),
) error {
	return tx.NewLocalRunner(r.db).Run(ctx, func(ctx context.Context) error {
		if err := clearBindings(ctx, owner); err != nil {
			return err
		}
		now, by := sqlkit.NowUTC(r.db, time.Second, time.Millisecond), ptrutil.PtrFromInt64(operatorID)
		for batch := range slices.Chunk(rels, 100) {
			args := make([]any, 0, 7*len(batch))
			for _, rel := range batch {
				id, from, to := keys(rel)
				args = append(args, id, from, to, now, by, now, by)
			}
			const values = "(?, ?, ?, ?, ?, ?, ?)"
			query := insert + values + strings.Repeat(", "+values, len(batch)-1)
			if _, err := sqlkit.Exec(ctx, r.db, query, args...); err != nil {
				return errs.Wrap(err, "批量写入权限绑定失败")
			}
		}
		return nil
	})
}
