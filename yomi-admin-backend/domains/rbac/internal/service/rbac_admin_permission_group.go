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

// PagePermissionGroups 分页查询权限组
func (s *RbacAdminService) PagePermissionGroups(ctx context.Context, in *input.PagePermissionGroupsInput) (*output.PagePermissionGroupsOutput, error) {
	if in == nil {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}
	if in.Status != "" && !enums.IsValidStatus(in.Status) {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}

	items, total, err := s.repo.PagePermissionGroups(ctx, in.Keyword, in.Status, in.Page, in.PageSize)
	if err != nil {
		return nil, err
	}
	return &output.PagePermissionGroupsOutput{Items: items, Total: total}, nil
}

// GetPermissionGroup 查询权限组详情
func (s *RbacAdminService) GetPermissionGroup(ctx context.Context, id int64) (*entity.PermissionGroupDetail, error) {
	if id <= 0 {
		return nil, errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}

	group, found, err := s.repo.FindPermissionGroupByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if !found {
		return nil, errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}

	permissionIDs, err := s.repo.ListPermissionIDsByGroupID(ctx, id)
	if err != nil {
		return nil, err
	}
	return &entity.PermissionGroupDetail{Group: group, PermissionIDs: permissionIDs}, nil
}

// CreatePermissionGroup 创建权限组
func (s *RbacAdminService) CreatePermissionGroup(ctx context.Context, in *input.CreatePermissionGroupInput) (*entity.PermissionGroup, error) {
	if in == nil {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}

	code := strings.TrimSpace(in.Code)
	groupName := strings.TrimSpace(in.Name)
	remark := strings.TrimSpace(in.Remark)
	if !validCode(code) || !validName(groupName) || !validRemark(remark) {
		return nil, errors.Sentinel(service_contract.ErrInvalidInput)
	}

	_, found, err := s.repo.FindPermissionGroupByCode(ctx, code)
	if err != nil {
		return nil, err
	}
	if found {
		return nil, errors.Sentinel(service_contract.ErrPermissionGroupCodeExists)
	}

	id, err := s.ids.NextID()
	if err != nil {
		return nil, errors.Wrap(err, "生成权限组 ID 失败")
	}
	group := &entity.PermissionGroup{
		ID:     id,
		Code:   code,
		Name:   groupName,
		Status: enums.StatusEnabled,
		Remark: remark,
	}
	if err := s.repo.CreatePermissionGroup(ctx, group, in.OperatorID); err != nil {
		if errors.Is(err, repo_contract.ErrDuplicatedKey) {
			return nil, errors.Sentinel(service_contract.ErrPermissionGroupCodeExists)
		}
		return nil, err
	}
	return group, nil
}

// UpdatePermissionGroup 更新权限组资料；启停走独立入口
func (s *RbacAdminService) UpdatePermissionGroup(ctx context.Context, in *input.UpdatePermissionGroupInput) error {
	if in == nil || in.ID <= 0 {
		return errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}

	groupName := strings.TrimSpace(in.Name)
	remark := strings.TrimSpace(in.Remark)
	if !validName(groupName) || !validRemark(remark) {
		return errors.Sentinel(service_contract.ErrInvalidInput)
	}

	group, found, err := s.repo.FindPermissionGroupByID(ctx, in.ID)
	if err != nil {
		return err
	}
	if !found {
		return errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}

	group.Name = groupName
	group.Remark = remark
	return s.repo.UpdatePermissionGroup(ctx, group, in.OperatorID)
}

// DeletePermissionGroup 硬删除权限组：仍有角色绑定时拒绝，并同步清理权限组权限关系
func (s *RbacAdminService) DeletePermissionGroup(ctx context.Context, in *input.DeletePermissionGroupInput) error {
	if in == nil || in.ID <= 0 {
		return errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}

	group, found, err := s.repo.FindPermissionGroupByID(ctx, in.ID)
	if err != nil {
		return err
	}
	if !found {
		return errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}

	boundRoles, err := s.repo.CountRoleGroupsByGroupID(ctx, group.ID)
	if err != nil {
		return err
	}
	if boundRoles > 0 {
		return errors.Sentinel(service_contract.ErrPermissionGroupBoundToRoles)
	}

	if err := s.repo.DeleteGroupPermissionsByGroupID(ctx, group.ID); err != nil {
		return err
	}
	return s.repo.DeletePermissionGroup(ctx, group.ID)
}

// SetPermissionGroupStatus 设置权限组启停
func (s *RbacAdminService) SetPermissionGroupStatus(ctx context.Context, in *input.SetPermissionGroupStatusInput) error {
	if in == nil || in.ID <= 0 {
		return errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}
	if !enums.IsValidStatus(in.Status) {
		return errors.Sentinel(service_contract.ErrInvalidInput)
	}

	group, found, err := s.repo.FindPermissionGroupByID(ctx, in.ID)
	if err != nil {
		return err
	}
	if !found {
		return errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}
	return s.repo.UpdatePermissionGroupStatus(ctx, group.ID, in.Status, in.OperatorID)
}

// BindGroupPermissions 覆盖权限组权限。
//
// 停用的权限允许绑定：它不会授予任何权限，由界面标注状态。
func (s *RbacAdminService) BindGroupPermissions(ctx context.Context, in *input.BindGroupPermissionsInput) error {
	if in == nil || in.GroupID <= 0 {
		return errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}

	permissionIDs, err := normalizeIDs(in.PermissionIDs)
	if err != nil {
		return err
	}

	group, found, err := s.repo.FindPermissionGroupByID(ctx, in.GroupID)
	if err != nil {
		return err
	}
	if !found {
		return errors.Sentinel(service_contract.ErrPermissionGroupNotFound)
	}

	if len(permissionIDs) > 0 {
		permissions, err := s.repo.FindPermissionsByIDs(ctx, permissionIDs)
		if err != nil {
			return err
		}
		if len(permissions) != len(permissionIDs) {
			return errors.Sentinel(service_contract.ErrPermissionNotFound)
		}
	}

	rels := make([]*entity.GroupPermissionRel, 0, len(permissionIDs))
	for _, permissionID := range permissionIDs {
		id, err := s.ids.NextID()
		if err != nil {
			return errors.Wrap(err, "生成权限组权限关系 ID 失败")
		}
		rels = append(rels, &entity.GroupPermissionRel{
			ID:           id,
			GroupID:      group.ID,
			PermissionID: permissionID,
		})
	}
	return s.repo.ReplaceGroupPermissions(ctx, group.ID, rels, in.OperatorID)
}
