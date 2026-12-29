// Package repo RBAC 域仓储实现
package repo

import (
	"context"
	"strings"
	"yomi-admin-backend/domains/rbac/internal/repo_contract"
	"yomi-admin-backend/domains/rbac/pkg/shared/entity"
	"yomi-admin-backend/domains/rbac/pkg/shared/enums"
	"yomi-admin-backend/persist/orm"

	yomidb "github.com/hwwadmin/yomi-boot/component/common/db"
	"github.com/hwwadmin/yomi-boot/component/common/db/tx"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
	sharedenums "github.com/hwwadmin/yomi-boot/component/core/shared/enums"
	"github.com/hwwadmin/yomi-boot/component/core/utils/ptrutil"

	"gorm.io/gorm"
)

// RbacRepo 角色、权限组、权限与关系仓储实现
type RbacRepo struct {
	orm.BaseRepository
	dbType sharedenums.DbType
}

var _ repo_contract.RbacRepo = (*RbacRepo)(nil)

// NewRbacRepo 创建 RBAC 仓储
func NewRbacRepo(d *gorm.DB, dbType sharedenums.DbType) *RbacRepo {
	return &RbacRepo{
		BaseRepository: orm.BaseRepository{DB: d},
		dbType:         dbType,
	}
}

// FindRoleByID 按主键查询角色
func (r *RbacRepo) FindRoleByID(ctx context.Context, id int64) (*entity.Role, bool, error) {
	var row roleModel
	found, err := r.FirstByID(ctx, id, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按主键查询角色失败")
	}
	if !found {
		return nil, false, nil
	}
	return toRoleEntity(&row), true, nil
}

// FindRoleByCode 按编码查询角色
func (r *RbacRepo) FindRoleByCode(ctx context.Context, code string) (*entity.Role, bool, error) {
	var row roleModel
	found, err := r.FirstByField(ctx, "code", code, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按编码查询角色失败")
	}
	if !found {
		return nil, false, nil
	}
	return toRoleEntity(&row), true, nil
}

// FindRolesByIDs 按主键批量查询角色
func (r *RbacRepo) FindRolesByIDs(ctx context.Context, ids []int64) ([]*entity.Role, error) {
	var rows []*roleModel
	if err := r.FindByIDs(ctx, ids, &roleModel{}, &rows); err != nil {
		return nil, errors.Wrap(err, "批量查询角色失败")
	}
	items := make([]*entity.Role, 0, len(rows))
	for _, row := range rows {
		items = append(items, toRoleEntity(row))
	}
	return items, nil
}

// ListAllRoles 列出全部角色（含禁用）
func (r *RbacRepo) ListAllRoles(ctx context.Context) ([]*entity.Role, error) {
	var rows []*roleModel
	if err := tx.Exec(ctx, r.DB).Model(&roleModel{}).Order("id ASC").Find(&rows).Error; err != nil {
		return nil, errors.Wrap(err, "查询全部角色失败")
	}
	items := make([]*entity.Role, 0, len(rows))
	for _, row := range rows {
		items = append(items, toRoleEntity(row))
	}
	return items, nil
}

// PageRoles 分页查询角色
func (r *RbacRepo) PageRoles(ctx context.Context, keyword string, status enums.Status, page, pageSize int) ([]*entity.Role, int64, error) {
	query := tx.Exec(ctx, r.DB).Model(&roleModel{})
	if keyword = strings.TrimSpace(keyword); keyword != "" {
		like := orm.LikeFull(keyword)
		query = query.Where("code LIKE ? OR name LIKE ?", like, like)
	}
	if status != "" {
		query = query.Where("status = ?", status)
	}

	var rows []*roleModel
	total, err := r.CountPage(ctx, query, page, pageSize, &rows, orm.OrderAsc("id"))
	if err != nil {
		return nil, 0, errors.Wrap(err, "分页查询角色失败")
	}

	items := make([]*entity.Role, 0, len(rows))
	for _, row := range rows {
		items = append(items, toRoleEntity(row))
	}
	return items, total, nil
}

// CreateRole 创建角色
func (r *RbacRepo) CreateRole(ctx context.Context, role *entity.Role, operatorID int64) error {
	if err := r.Create(ctx, toRoleModel(role, operatorID)); err != nil {
		if yomidb.IsDuplicateKey(err, r.dbType) {
			return errors.Sentinel(repo_contract.ErrDuplicatedKey)
		}
		return err
	}
	return nil
}

// UpdateRole 更新角色资料
func (r *RbacRepo) UpdateRole(ctx context.Context, role *entity.Role, operatorID int64) error {
	updates := map[string]any{
		"name":      role.Name,
		"remark":    role.Remark,
		"update_by": ptrutil.PtrFromInt64(operatorID),
	}
	if err := r.UpdateByID(ctx, role.ID, &roleModel{}, updates); err != nil {
		return errors.Wrap(err, "更新角色失败")
	}
	return nil
}

// UpdateRoleStatus 更新角色启停
func (r *RbacRepo) UpdateRoleStatus(ctx context.Context, id int64, status enums.Status, operatorID int64) error {
	updates := map[string]any{
		"status":    status,
		"update_by": ptrutil.PtrFromInt64(operatorID),
	}
	if err := r.UpdateByID(ctx, id, &roleModel{}, updates); err != nil {
		return errors.Wrap(err, "更新角色状态失败")
	}
	return nil
}

// DeleteRole 硬删除角色
func (r *RbacRepo) DeleteRole(ctx context.Context, id int64) error {
	if err := r.DeleteByID(ctx, id, &roleModel{}); err != nil {
		return errors.Wrap(err, "删除角色失败")
	}
	return nil
}

// FindPermissionGroupByID 按主键查询权限组
func (r *RbacRepo) FindPermissionGroupByID(ctx context.Context, id int64) (*entity.PermissionGroup, bool, error) {
	var row permissionGroupModel
	found, err := r.FirstByID(ctx, id, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按主键查询权限组失败")
	}
	if !found {
		return nil, false, nil
	}
	return toPermissionGroupEntity(&row), true, nil
}

// FindPermissionGroupByCode 按编码查询权限组
func (r *RbacRepo) FindPermissionGroupByCode(ctx context.Context, code string) (*entity.PermissionGroup, bool, error) {
	var row permissionGroupModel
	found, err := r.FirstByField(ctx, "code", code, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按编码查询权限组失败")
	}
	if !found {
		return nil, false, nil
	}
	return toPermissionGroupEntity(&row), true, nil
}

// FindPermissionGroupsByIDs 按主键批量查询权限组
func (r *RbacRepo) FindPermissionGroupsByIDs(ctx context.Context, ids []int64) ([]*entity.PermissionGroup, error) {
	var rows []*permissionGroupModel
	if err := r.FindByIDs(ctx, ids, &permissionGroupModel{}, &rows); err != nil {
		return nil, errors.Wrap(err, "批量查询权限组失败")
	}
	items := make([]*entity.PermissionGroup, 0, len(rows))
	for _, row := range rows {
		items = append(items, toPermissionGroupEntity(row))
	}
	return items, nil
}

// PagePermissionGroups 分页查询权限组
func (r *RbacRepo) PagePermissionGroups(ctx context.Context, keyword string, status enums.Status, page, pageSize int) ([]*entity.PermissionGroup, int64, error) {
	query := tx.Exec(ctx, r.DB).Model(&permissionGroupModel{})
	if keyword = strings.TrimSpace(keyword); keyword != "" {
		like := orm.LikeFull(keyword)
		query = query.Where("code LIKE ? OR name LIKE ?", like, like)
	}
	if status != "" {
		query = query.Where("status = ?", status)
	}

	var rows []*permissionGroupModel
	total, err := r.CountPage(ctx, query, page, pageSize, &rows, orm.OrderAsc("id"))
	if err != nil {
		return nil, 0, errors.Wrap(err, "分页查询权限组失败")
	}

	items := make([]*entity.PermissionGroup, 0, len(rows))
	for _, row := range rows {
		items = append(items, toPermissionGroupEntity(row))
	}
	return items, total, nil
}

// CreatePermissionGroup 创建权限组
func (r *RbacRepo) CreatePermissionGroup(ctx context.Context, group *entity.PermissionGroup, operatorID int64) error {
	if err := r.Create(ctx, toPermissionGroupModel(group, operatorID)); err != nil {
		if yomidb.IsDuplicateKey(err, r.dbType) {
			return errors.Sentinel(repo_contract.ErrDuplicatedKey)
		}
		return err
	}
	return nil
}

// UpdatePermissionGroup 更新权限组资料
func (r *RbacRepo) UpdatePermissionGroup(ctx context.Context, group *entity.PermissionGroup, operatorID int64) error {
	updates := map[string]any{
		"name":      group.Name,
		"remark":    group.Remark,
		"update_by": ptrutil.PtrFromInt64(operatorID),
	}
	if err := r.UpdateByID(ctx, group.ID, &permissionGroupModel{}, updates); err != nil {
		return errors.Wrap(err, "更新权限组失败")
	}
	return nil
}

// UpdatePermissionGroupStatus 更新权限组启停
func (r *RbacRepo) UpdatePermissionGroupStatus(ctx context.Context, id int64, status enums.Status, operatorID int64) error {
	updates := map[string]any{
		"status":    status,
		"update_by": ptrutil.PtrFromInt64(operatorID),
	}
	if err := r.UpdateByID(ctx, id, &permissionGroupModel{}, updates); err != nil {
		return errors.Wrap(err, "更新权限组状态失败")
	}
	return nil
}

// DeletePermissionGroup 硬删除权限组
func (r *RbacRepo) DeletePermissionGroup(ctx context.Context, id int64) error {
	if err := r.DeleteByID(ctx, id, &permissionGroupModel{}); err != nil {
		return errors.Wrap(err, "删除权限组失败")
	}
	return nil
}

// FindPermissionByID 按主键查询权限
func (r *RbacRepo) FindPermissionByID(ctx context.Context, id int64) (*entity.Permission, bool, error) {
	var row permissionModel
	found, err := r.FirstByID(ctx, id, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按主键查询权限失败")
	}
	if !found {
		return nil, false, nil
	}
	return toPermissionEntity(&row), true, nil
}

// FindPermissionByCode 按编码查询权限
func (r *RbacRepo) FindPermissionByCode(ctx context.Context, code string) (*entity.Permission, bool, error) {
	var row permissionModel
	found, err := r.FirstByField(ctx, "code", code, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按编码查询权限失败")
	}
	if !found {
		return nil, false, nil
	}
	return toPermissionEntity(&row), true, nil
}

// FindPermissionByUIPath 按菜单路径查询权限
func (r *RbacRepo) FindPermissionByUIPath(ctx context.Context, uiPath string) (*entity.Permission, bool, error) {
	var row permissionModel
	found, err := r.FirstByField(ctx, "ui_path", uiPath, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按菜单路径查询权限失败")
	}
	if !found {
		return nil, false, nil
	}
	return toPermissionEntity(&row), true, nil
}

// FindPermissionByHTTPRoute 按 HTTP 方法 + 路由模板查询权限
func (r *RbacRepo) FindPermissionByHTTPRoute(ctx context.Context, method, path string) (*entity.Permission, bool, error) {
	var row permissionModel
	err := tx.Exec(ctx, r.DB).
		Where("http_method = ? AND http_path = ?", method, path).
		First(&row).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, false, nil
	}
	if err != nil {
		return nil, false, errors.Wrap(err, "按 HTTP 路由查询权限失败")
	}
	return toPermissionEntity(&row), true, nil
}

// FindPermissionsByIDs 按主键批量查询权限
func (r *RbacRepo) FindPermissionsByIDs(ctx context.Context, ids []int64) ([]*entity.Permission, error) {
	var rows []*permissionModel
	if err := r.FindByIDs(ctx, ids, &permissionModel{}, &rows); err != nil {
		return nil, errors.Wrap(err, "批量查询权限失败")
	}
	items := make([]*entity.Permission, 0, len(rows))
	for _, row := range rows {
		items = append(items, toPermissionEntity(row))
	}
	return items, nil
}

// PagePermissions 分页查询权限目录
func (r *RbacRepo) PagePermissions(ctx context.Context, keyword string, permissionType enums.PermissionType, status enums.Status, page, pageSize int) ([]*entity.Permission, int64, error) {
	query := tx.Exec(ctx, r.DB).Model(&permissionModel{})
	if keyword = strings.TrimSpace(keyword); keyword != "" {
		like := orm.LikeFull(keyword)
		query = query.Where("code LIKE ? OR name LIKE ?", like, like)
	}
	if permissionType != "" {
		query = query.Where("permission_type = ?", permissionType)
	}
	if status != "" {
		query = query.Where("status = ?", status)
	}

	var rows []*permissionModel
	total, err := r.CountPage(ctx, query, page, pageSize, &rows, orm.OrderAsc("id"))
	if err != nil {
		return nil, 0, errors.Wrap(err, "分页查询权限失败")
	}

	items := make([]*entity.Permission, 0, len(rows))
	for _, row := range rows {
		items = append(items, toPermissionEntity(row))
	}
	return items, total, nil
}

// UpdatePermissionStatus 更新权限启停
func (r *RbacRepo) UpdatePermissionStatus(ctx context.Context, id int64, status enums.Status, operatorID int64) error {
	updates := map[string]any{
		"status":    status,
		"update_by": ptrutil.PtrFromInt64(operatorID),
	}
	if err := r.UpdateByID(ctx, id, &permissionModel{}, updates); err != nil {
		return errors.Wrap(err, "更新权限状态失败")
	}
	return nil
}

// CreatePermission 创建权限。
//
// 三个唯一键（编码、菜单路径、接口路由）都收敛为 ErrDuplicatedKey，
// 具体撞了哪个字段由服务层回查确认，仓储不解析驱动错误里的索引名。
func (r *RbacRepo) CreatePermission(ctx context.Context, permission *entity.Permission, operatorID int64) error {
	if err := r.Create(ctx, toPermissionModel(permission, operatorID)); err != nil {
		if yomidb.IsDuplicateKey(err, r.dbType) {
			return errors.Sentinel(repo_contract.ErrDuplicatedKey)
		}
		return err
	}
	return nil
}

// UpdatePermission 更新权限资料
func (r *RbacRepo) UpdatePermission(ctx context.Context, permission *entity.Permission, operatorID int64) error {
	updates := map[string]any{
		"name":        permission.Name,
		"ui_path":     ptrutil.PtrFromString(permission.UIPath),
		"http_method": ptrutil.PtrFromString(permission.HTTPMethod),
		"http_path":   ptrutil.PtrFromString(permission.HTTPPath),
		"remark":      permission.Remark,
		"update_by":   ptrutil.PtrFromInt64(operatorID),
	}
	if err := r.UpdateByID(ctx, permission.ID, &permissionModel{}, updates); err != nil {
		if yomidb.IsDuplicateKey(err, r.dbType) {
			return errors.Sentinel(repo_contract.ErrDuplicatedKey)
		}
		return errors.Wrap(err, "更新权限失败")
	}
	return nil
}

// DeletePermission 硬删除权限
func (r *RbacRepo) DeletePermission(ctx context.Context, id int64) error {
	if err := r.DeleteByID(ctx, id, &permissionModel{}); err != nil {
		return errors.Wrap(err, "删除权限失败")
	}
	return nil
}
