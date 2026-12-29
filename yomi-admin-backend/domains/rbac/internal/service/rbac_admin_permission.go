package service

import (
	"context"
	"strings"
	"yomi-admin-backend/domains/rbac/internal/repo_contract"
	"yomi-admin-backend/domains/rbac/pkg/shared/entity"
	"yomi-admin-backend/domains/rbac/pkg/shared/enums"
	"yomi-admin-backend/domains/rbac/pkg/shared/input"
	"yomi-admin-backend/domains/rbac/pkg/shared/output"
	"yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// PagePermissions 分页查询权限目录
func (s *RbacAdminService) PagePermissions(ctx context.Context, in *input.PagePermissionsInput) (*output.PagePermissionsOutput, error) {
	if in == nil {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}
	if in.Type != "" && !enums.IsValidPermissionType(in.Type) {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}
	if in.Status != "" && !enums.IsValidStatus(in.Status) {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}

	items, total, err := s.repo.PagePermissions(ctx, in.Keyword, in.Type, in.Status, in.Page, in.PageSize)
	if err != nil {
		return nil, err
	}
	return &output.PagePermissionsOutput{Items: items, Total: total}, nil
}

// CreatePermission 创建权限
func (s *RbacAdminService) CreatePermission(ctx context.Context, in *input.CreatePermissionInput) (*entity.Permission, error) {
	if in == nil {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}

	code := strings.TrimSpace(in.Code)
	permissionName := strings.TrimSpace(in.Name)
	remark := strings.TrimSpace(in.Remark)
	if !validPermissionCode(code) || !validName(permissionName) || !validRemark(remark) {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}

	permission, ok := normalizePermissionResource(in.Type, in.UIPath, in.HTTPMethod, in.HTTPPath)
	if !ok {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}

	_, found, err := s.repo.FindPermissionByCode(ctx, code)
	if err != nil {
		return nil, err
	}
	if found {
		return nil, errors.Sentinel(service_contract.ErrPermissionCodeExists)
	}
	if err := s.ensurePermissionResourceFree(ctx, permission, 0); err != nil {
		return nil, err
	}

	id, err := s.ids.NextID()
	if err != nil {
		return nil, errors.Wrap(err, "生成权限 ID 失败")
	}
	permission.ID = id
	permission.Code = code
	permission.Name = permissionName
	permission.Status = enums.StatusEnabled
	permission.Remark = remark
	if err := s.repo.CreatePermission(ctx, permission, in.OperatorID); err != nil {
		if errors.Is(err, repo_contract.ErrDuplicatedKey) {
			return nil, s.resolveCreatePermissionConflict(ctx, code, permission)
		}
		return nil, err
	}
	return permission, nil
}

// UpdatePermission 更新权限资料；编码与类型不可变
func (s *RbacAdminService) UpdatePermission(ctx context.Context, in *input.UpdatePermissionInput) error {
	if in == nil || in.ID <= 0 {
		return errors.Sentinel(service_contract.ErrPermissionNotFound)
	}

	permissionName := strings.TrimSpace(in.Name)
	remark := strings.TrimSpace(in.Remark)
	if !validName(permissionName) || !validRemark(remark) {
		return errors.Sentinel(service_contract.ErrInvalidInput)
	}

	permission, found, err := s.repo.FindPermissionByID(ctx, in.ID)
	if err != nil {
		return err
	}
	if !found {
		return errors.Sentinel(service_contract.ErrPermissionNotFound)
	}

	resource, ok := normalizePermissionResource(permission.Type, in.UIPath, in.HTTPMethod, in.HTTPPath)
	if !ok {
		return errors.Sentinel(service_contract.ErrInvalidInput)
	}
	if err := s.ensurePermissionResourceFree(ctx, resource, permission.ID); err != nil {
		return err
	}

	permission.Name = permissionName
	permission.UIPath = resource.UIPath
	permission.HTTPMethod = resource.HTTPMethod
	permission.HTTPPath = resource.HTTPPath
	permission.Remark = remark
	if err := s.repo.UpdatePermission(ctx, permission, in.OperatorID); err != nil {
		if errors.Is(err, repo_contract.ErrDuplicatedKey) {
			return errors.Sentinel(service_contract.ErrPermissionResourceExists)
		}
		return err
	}
	return nil
}

// DeletePermission 硬删除权限，并同步清理权限组对它的引用
func (s *RbacAdminService) DeletePermission(ctx context.Context, in *input.DeletePermissionInput) error {
	if in == nil || in.ID <= 0 {
		return errors.Sentinel(service_contract.ErrPermissionNotFound)
	}

	_, found, err := s.repo.FindPermissionByID(ctx, in.ID)
	if err != nil {
		return err
	}
	if !found {
		return errors.Sentinel(service_contract.ErrPermissionNotFound)
	}

	if err := s.repo.DeleteGroupPermissionsByPermissionID(ctx, in.ID); err != nil {
		return err
	}
	return s.repo.DeletePermission(ctx, in.ID)
}

// SetPermissionStatus 设置权限启停
func (s *RbacAdminService) SetPermissionStatus(ctx context.Context, in *input.SetPermissionStatusInput) error {
	if in == nil || in.ID <= 0 {
		return errors.Sentinel(service_contract.ErrPermissionNotFound)
	}
	if !enums.IsValidStatus(in.Status) {
		return errors.Sentinel(service_contract.ErrInvalidInput)
	}

	_, found, err := s.repo.FindPermissionByID(ctx, in.ID)
	if err != nil {
		return err
	}
	if !found {
		return errors.Sentinel(service_contract.ErrPermissionNotFound)
	}
	return s.repo.UpdatePermissionStatus(ctx, in.ID, in.Status, in.OperatorID)
}

// validPermissionCode 判断权限编码是否合法
func validPermissionCode(code string) bool {
	return len(code) >= 3 && len(code) <= maxPermissionCode && permissionCodePattern.MatchString(code)
}

// validUIPath 判断菜单路径是否合法
func validUIPath(uiPath string) bool {
	return strings.HasPrefix(uiPath, "/") && len(uiPath) <= maxResourceLength && !containsSpace(uiPath)
}

// validHTTPPath 判断接口路由模板是否合法：以 / 开头、长度受限、不含空白。
//
// 不强制 /api 前缀，便于对接网关改写或多前缀部署；路径是否真能匹配到路由由配置者自行保证。
func validHTTPPath(httpPath string) bool {
	return strings.HasPrefix(httpPath, "/") && len(httpPath) <= maxResourceLength && !containsSpace(httpPath)
}

// validHTTPMethod 判断 HTTP 方法是否合法
func validHTTPMethod(method string) bool {
	switch method {
	case "GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS":
		return true
	default:
		return false
	}
}

// containsSpace 判断字符串是否包含空白字符
func containsSpace(value string) bool {
	return strings.ContainsAny(value, " \t\r\n")
}

// normalizePermissionResource 按权限类型归一化资源字段：菜单只看 uiPath，接口只看 method + path
func normalizePermissionResource(permissionType enums.PermissionType, uiPath, httpMethod, httpPath string) (*entity.Permission, bool) {
	uiPath = strings.TrimSpace(uiPath)
	httpMethod = strings.ToUpper(strings.TrimSpace(httpMethod))
	httpPath = strings.TrimSpace(httpPath)

	switch permissionType {
	case enums.PermissionTypeMenu:
		if !validUIPath(uiPath) {
			return nil, false
		}
		return &entity.Permission{Type: permissionType, UIPath: uiPath}, true
	case enums.PermissionTypeAPI:
		if !validHTTPMethod(httpMethod) || !validHTTPPath(httpPath) {
			return nil, false
		}
		return &entity.Permission{Type: permissionType, HTTPMethod: httpMethod, HTTPPath: httpPath}, true
	default:
		return nil, false
	}
}

// resolveCreatePermissionConflict 在插入撞唯一键时回查冲突字段，返回准确的业务错误。
//
// 仓储把重复键统一收敛成一个哨兵，无法区分撞的是编码还是资源；预检查与插入之间存在
// 并发窗口，因此这里按“编码优先”的顺序回查确认，避免把编码冲突误报成资源冲突。
func (s *RbacAdminService) resolveCreatePermissionConflict(ctx context.Context, code string, permission *entity.Permission) error {
	_, found, err := s.repo.FindPermissionByCode(ctx, code)
	if err != nil {
		return err
	}
	if found {
		return errors.Sentinel(service_contract.ErrPermissionCodeExists)
	}

	if err := s.ensurePermissionResourceFree(ctx, permission, 0); err != nil {
		return err
	}

	// 冲突行在回查前已被删除等极端情况：保守返回资源冲突，不暴露数据库细节
	return errors.Sentinel(service_contract.ErrPermissionResourceExists)
}

// ensurePermissionResourceFree 校验权限资源未被其它权限占用
func (s *RbacAdminService) ensurePermissionResourceFree(ctx context.Context, permission *entity.Permission, excludeID int64) error {
	var (
		existing *entity.Permission
		found    bool
		err      error
	)
	if permission.Type == enums.PermissionTypeMenu {
		existing, found, err = s.repo.FindPermissionByUIPath(ctx, permission.UIPath)
	} else {
		existing, found, err = s.repo.FindPermissionByHTTPRoute(ctx, permission.HTTPMethod, permission.HTTPPath)
	}
	if err != nil {
		return err
	}
	if found && existing.ID != excludeID {
		return errors.Sentinel(service_contract.ErrPermissionResourceExists)
	}
	return nil
}
