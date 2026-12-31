package repo

import (
	"context"
	"yomi-admin-backend/domains/rbac/internal/repo_contract"

	"github.com/hwwadmin/yomi-boot-infra/database/sqlkit"
	"github.com/hwwadmin/yomi-boot/errs"
)

var _ repo_contract.AuthGraphReader = (*RbacRepo)(nil)

// LoadAuthGraph 调用方在同一事务内读取六张表，避免读到只写入了一部分的关系。
func (r *RbacRepo) LoadAuthGraph(ctx context.Context) (*repo_contract.AuthGraph, error) {
	var graph repo_contract.AuthGraph
	var err error
	graph.Roles, err = r.ListAllRoles(ctx)
	if err != nil {
		return nil, err
	}
	graph.Permissions, err = sqlkit.ScanMany(ctx, r.db, scanPermission, selectPermission+" ORDER BY id")
	if err != nil {
		return nil, errs.Wrap(err, "读取权限失败")
	}
	graph.PermissionGroups, err = sqlkit.ScanMany(ctx, r.db, scanPermissionGroup, selectPermissionGroup+" ORDER BY id")
	if err != nil {
		return nil, errs.Wrap(err, "读取权限组失败")
	}
	graph.UserRoles, err = r.loadBindings(ctx, "SELECT user_id, role_id FROM t_rbac_user_role_rel WHERE delete_time IS NULL ORDER BY id")
	if err != nil {
		return nil, errs.Wrap(err, "读取用户角色关系失败")
	}
	graph.RoleGroups, err = r.loadBindings(ctx, "SELECT role_id, group_id FROM t_rbac_role_group_rel WHERE delete_time IS NULL ORDER BY id")
	if err != nil {
		return nil, errs.Wrap(err, "读取角色权限组关系失败")
	}
	graph.GroupPermissions, err = r.loadBindings(ctx, "SELECT group_id, permission_id FROM t_rbac_group_permission_rel WHERE delete_time IS NULL ORDER BY id")
	if err != nil {
		return nil, errs.Wrap(err, "读取权限组权限关系失败")
	}
	return &graph, nil
}

func (r *RbacRepo) loadBindings(ctx context.Context, query string) (map[int64][]int64, error) {
	rows, err := sqlkit.ScanMany(ctx, r.db, scanBinding, query)
	if err != nil {
		return nil, err
	}
	result := make(map[int64][]int64)
	for _, row := range rows {
		result[row.owner] = append(result[row.owner], row.target)
	}
	return result, nil
}
