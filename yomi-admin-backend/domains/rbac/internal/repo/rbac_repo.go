// Package repo RBAC 域仓储实现。
package repo

import (
	"context"
	"database/sql"
	"time"
	"yomi-admin-backend/domains/rbac/internal/repo_contract"
	"yomi-admin-backend/domains/rbac/pkg/shared/entity"
	"yomi-admin-backend/domains/rbac/pkg/shared/enums"

	db "github.com/hwwadmin/yomi-boot-infra/database"
	"github.com/hwwadmin/yomi-boot-infra/database/sqlkit"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	"github.com/hwwadmin/yomi-boot-infra/types/ptrutil"
	"github.com/hwwadmin/yomi-boot/errs"
)

type RbacRepo struct{ db *sql.DB }

var _ repo_contract.RbacRepo = (*RbacRepo)(nil)

func NewRbacRepo(db *sql.DB) *RbacRepo { return &RbacRepo{db: db} }

func catalogFilter(keyword string, status enums.Status) sqlkit.Filter {
	var f sqlkit.Filter
	f.AndLike("code LIKE ? OR name LIKE ?", keyword)
	if status != "" {
		f.And("status = ?", status)
	}
	return f
}

// 具体冲突字段由服务层回查，仓储不解析驱动返回的索引名。
func (r *RbacRepo) writeUnique(err error, message string) error {
	if err != nil && db.IsDuplicateKeyFor(r.db, err) {
		return errs.Sentinel(repo_contract.ErrDuplicatedKey)
	}
	return errs.Wrap(err, "%s", message)
}

const (
	roleColumns = "r.id, r.code, r.name, r.builtin, r.status, r.remark, r.create_time, r.update_time"
	roleFrom    = "FROM t_rbac_role r WHERE r.delete_time IS NULL"
	selectRole  = "SELECT " + roleColumns + " " + roleFrom
)

func (r *RbacRepo) FindRoleByID(ctx context.Context, id int64) (*entity.Role, bool, error) {
	item, found, err := sqlkit.ScanOne(ctx, r.db, scanRole, selectRole+" AND id = ?", id)
	return item, found, errs.Wrap(err, "按主键查询角色失败")
}

func (r *RbacRepo) FindRoleByCode(ctx context.Context, code string) (*entity.Role, bool, error) {
	item, found, err := sqlkit.ScanOne(ctx, r.db, scanRole, selectRole+" AND code = ?", code)
	return item, found, errs.Wrap(err, "按编码查询角色失败")
}

func (r *RbacRepo) FindRolesByIDs(ctx context.Context, ids []int64) ([]*entity.Role, error) {
	items, err := sqlkit.ByIDs(ctx, r.db, scanRole, selectRole+" AND id IN", "", ids)
	return items, errs.Wrap(err, "批量查询角色失败")
}

func (r *RbacRepo) ListAllRoles(ctx context.Context) ([]*entity.Role, error) {
	roles, err := sqlkit.ScanMany(ctx, r.db, scanRole, selectRole+" ORDER BY id ASC")
	return roles, errs.Wrap(err, "查询全部角色失败")
}

func (r *RbacRepo) PageRoles(ctx context.Context, keyword string, status enums.Status, page, pageSize int) ([]*entity.Role, int64, error) {
	f := catalogFilter(keyword, status)
	paging := dto.PageInput{Page: page, PageSize: pageSize}
	paging.ValiPage()
	items, total, err := sqlkit.Page(ctx, r.db, scanRole, roleColumns, roleFrom, f, paging.Page, paging.PageSize, sqlkit.OrderAsc("id"))
	return items, total, errs.Wrap(err, "分页查询角色失败")
}

func (r *RbacRepo) CreateRole(ctx context.Context, v *entity.Role, operatorID int64) error {
	const query = `INSERT INTO t_rbac_role
        (id, code, name, builtin, status, remark, create_time, update_time, create_by, update_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
	now, by := sqlkit.NowUTC(r.db, time.Second, time.Millisecond), ptrutil.PtrFromInt64(operatorID)
	_, err := sqlkit.Exec(ctx, r.db, query, v.ID, v.Code, v.Name, v.Builtin, v.Status, v.Remark, now, now, by, by)
	return r.writeUnique(err, "创建角色失败")
}

func (r *RbacRepo) UpdateRole(ctx context.Context, v *entity.Role, operatorID int64) error {
	const query = `UPDATE t_rbac_role SET name = ?, remark = ?, update_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	_, err := sqlkit.Exec(ctx, r.db, query, v.Name, v.Remark, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), v.ID)
	return errs.Wrap(err, "更新角色失败")
}

func (r *RbacRepo) UpdateRoleStatus(ctx context.Context, id int64, status enums.Status, operatorID int64) error {
	const query = `UPDATE t_rbac_role SET status = ?, update_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	_, err := sqlkit.Exec(ctx, r.db, query, status, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), id)
	return errs.Wrap(err, "更新角色状态失败")
}

func (r *RbacRepo) DeleteRole(ctx context.Context, id int64) error {
	_, err := sqlkit.Exec(ctx, r.db, "DELETE FROM t_rbac_role WHERE id = ?", id)
	return errs.Wrap(err, "删除角色失败")
}

const (
	groupColumns          = "g.id, g.code, g.name, g.status, g.remark, g.create_time, g.update_time"
	groupFrom             = "FROM t_rbac_permission_group g WHERE g.delete_time IS NULL"
	selectPermissionGroup = "SELECT " + groupColumns + " " + groupFrom
)

func (r *RbacRepo) FindPermissionGroupByID(ctx context.Context, id int64) (*entity.PermissionGroup, bool, error) {
	item, found, err := sqlkit.ScanOne(ctx, r.db, scanPermissionGroup, selectPermissionGroup+" AND id = ?", id)
	return item, found, errs.Wrap(err, "按主键查询权限组失败")
}

func (r *RbacRepo) FindPermissionGroupByCode(ctx context.Context, code string) (*entity.PermissionGroup, bool, error) {
	item, found, err := sqlkit.ScanOne(ctx, r.db, scanPermissionGroup, selectPermissionGroup+" AND code = ?", code)
	return item, found, errs.Wrap(err, "按编码查询权限组失败")
}

func (r *RbacRepo) FindPermissionGroupsByIDs(ctx context.Context, ids []int64) ([]*entity.PermissionGroup, error) {
	items, err := sqlkit.ByIDs(ctx, r.db, scanPermissionGroup, selectPermissionGroup+" AND id IN", "", ids)
	return items, errs.Wrap(err, "批量查询权限组失败")
}

func (r *RbacRepo) PagePermissionGroups(ctx context.Context, keyword string, status enums.Status, page, pageSize int) ([]*entity.PermissionGroup, int64, error) {
	f := catalogFilter(keyword, status)
	paging := dto.PageInput{Page: page, PageSize: pageSize}
	paging.ValiPage()
	items, total, err := sqlkit.Page(ctx, r.db, scanPermissionGroup, groupColumns, groupFrom, f, paging.Page, paging.PageSize, sqlkit.OrderAsc("id"))
	return items, total, errs.Wrap(err, "分页查询权限组失败")
}

func (r *RbacRepo) CreatePermissionGroup(ctx context.Context, v *entity.PermissionGroup, operatorID int64) error {
	const query = `INSERT INTO t_rbac_permission_group
        (id, code, name, status, remark, create_time, update_time, create_by, update_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
	now, by := sqlkit.NowUTC(r.db, time.Second, time.Millisecond), ptrutil.PtrFromInt64(operatorID)
	_, err := sqlkit.Exec(ctx, r.db, query, v.ID, v.Code, v.Name, v.Status, v.Remark, now, now, by, by)
	return r.writeUnique(err, "创建权限组失败")
}

func (r *RbacRepo) UpdatePermissionGroup(ctx context.Context, v *entity.PermissionGroup, operatorID int64) error {
	const query = `UPDATE t_rbac_permission_group SET name = ?, remark = ?, update_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	_, err := sqlkit.Exec(ctx, r.db, query, v.Name, v.Remark, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), v.ID)
	return errs.Wrap(err, "更新权限组失败")
}

func (r *RbacRepo) UpdatePermissionGroupStatus(ctx context.Context, id int64, status enums.Status, operatorID int64) error {
	const query = `UPDATE t_rbac_permission_group SET status = ?, update_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	_, err := sqlkit.Exec(ctx, r.db, query, status, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), id)
	return errs.Wrap(err, "更新权限组状态失败")
}

func (r *RbacRepo) DeletePermissionGroup(ctx context.Context, id int64) error {
	_, err := sqlkit.Exec(ctx, r.db, "DELETE FROM t_rbac_permission_group WHERE id = ?", id)
	return errs.Wrap(err, "删除权限组失败")
}

const (
	permissionColumns = "p.id, p.code, p.name, p.permission_type, p.ui_path, p.http_method, p.http_path, p.status, p.remark, p.create_time, p.update_time"
	permissionFrom    = "FROM t_rbac_permission p WHERE p.delete_time IS NULL"
	selectPermission  = "SELECT " + permissionColumns + " " + permissionFrom
)

func (r *RbacRepo) FindPermissionByID(ctx context.Context, id int64) (*entity.Permission, bool, error) {
	item, found, err := sqlkit.ScanOne(ctx, r.db, scanPermission, selectPermission+" AND id = ?", id)
	return item, found, errs.Wrap(err, "按主键查询权限失败")
}

func (r *RbacRepo) FindPermissionByCode(ctx context.Context, code string) (*entity.Permission, bool, error) {
	item, found, err := sqlkit.ScanOne(ctx, r.db, scanPermission, selectPermission+" AND code = ?", code)
	return item, found, errs.Wrap(err, "按编码查询权限失败")
}

func (r *RbacRepo) FindPermissionByUIPath(ctx context.Context, uiPath string) (*entity.Permission, bool, error) {
	item, found, err := sqlkit.ScanOne(ctx, r.db, scanPermission, selectPermission+" AND ui_path = ?", uiPath)
	return item, found, errs.Wrap(err, "按菜单路径查询权限失败")
}

func (r *RbacRepo) FindPermissionByHTTPRoute(ctx context.Context, method, path string) (*entity.Permission, bool, error) {
	item, found, err := sqlkit.ScanOne(ctx, r.db, scanPermission, selectPermission+" AND http_method = ? AND http_path = ?", method, path)
	return item, found, errs.Wrap(err, "按 HTTP 路由查询权限失败")
}

func (r *RbacRepo) FindPermissionsByIDs(ctx context.Context, ids []int64) ([]*entity.Permission, error) {
	items, err := sqlkit.ByIDs(ctx, r.db, scanPermission, selectPermission+" AND id IN", "", ids)
	return items, errs.Wrap(err, "批量查询权限失败")
}

func (r *RbacRepo) PagePermissions(ctx context.Context, keyword string, permissionType enums.PermissionType, status enums.Status, page, pageSize int) ([]*entity.Permission, int64, error) {
	f := catalogFilter(keyword, status)
	if permissionType != "" {
		f.And("permission_type = ?", permissionType)
	}
	paging := dto.PageInput{Page: page, PageSize: pageSize}
	paging.ValiPage()
	items, total, err := sqlkit.Page(ctx, r.db, scanPermission, permissionColumns, permissionFrom, f, paging.Page, paging.PageSize, sqlkit.OrderAsc("id"))
	return items, total, errs.Wrap(err, "分页查询权限失败")
}

func (r *RbacRepo) CreatePermission(ctx context.Context, v *entity.Permission, operatorID int64) error {
	const query = `INSERT INTO t_rbac_permission
        (id, code, name, permission_type, ui_path, http_method, http_path, status, remark, create_time, update_time, create_by, update_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
	now, by := sqlkit.NowUTC(r.db, time.Second, time.Millisecond), ptrutil.PtrFromInt64(operatorID)
	_, err := sqlkit.Exec(ctx, r.db, query, v.ID, v.Code, v.Name, v.Type,
		ptrutil.PtrFromString(v.UIPath), ptrutil.PtrFromString(v.HTTPMethod), ptrutil.PtrFromString(v.HTTPPath),
		v.Status, v.Remark, now, now, by, by)
	return r.writeUnique(err, "创建权限失败")
}

func (r *RbacRepo) UpdatePermission(ctx context.Context, v *entity.Permission, operatorID int64) error {
	const query = `UPDATE t_rbac_permission SET name = ?, ui_path = ?, http_method = ?, http_path = ?, remark = ?, update_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	_, err := sqlkit.Exec(ctx, r.db, query, v.Name, ptrutil.PtrFromString(v.UIPath), ptrutil.PtrFromString(v.HTTPMethod),
		ptrutil.PtrFromString(v.HTTPPath), v.Remark, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), v.ID)
	return r.writeUnique(err, "更新权限失败")
}

func (r *RbacRepo) UpdatePermissionStatus(ctx context.Context, id int64, status enums.Status, operatorID int64) error {
	const query = `UPDATE t_rbac_permission SET status = ?, update_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	_, err := sqlkit.Exec(ctx, r.db, query, status, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), id)
	return errs.Wrap(err, "更新权限状态失败")
}

func (r *RbacRepo) DeletePermission(ctx context.Context, id int64) error {
	_, err := sqlkit.Exec(ctx, r.db, "DELETE FROM t_rbac_permission WHERE id = ?", id)
	return errs.Wrap(err, "删除权限失败")
}
