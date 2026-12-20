package view

import (
	"yomi-admin-backend/apps/server/internal/support"
	rbacentity "yomi-admin-backend/domains/rbac/pkg/shared/entity"
	rbacenums "yomi-admin-backend/domains/rbac/pkg/shared/enums"
	rbacoutput "yomi-admin-backend/domains/rbac/pkg/shared/output"

	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// PageRolesInput 角色分页入参
type PageRolesInput struct {
	dto.PageInput
	Keyword string           `json:"keyword"`
	Status  rbacenums.Status `json:"status"`
}

// RoleItem 角色列表项
type RoleItem struct {
	ID         dto.JSONInt64    `json:"id"`
	Code       string           `json:"code"`
	Name       string           `json:"name"`
	Builtin    bool             `json:"builtin"`
	Status     rbacenums.Status `json:"status"`
	Remark     string           `json:"remark"`
	CreateTime int64            `json:"createTime"`
	UpdateTime int64            `json:"updateTime"`
}

// RoleDetailOutput 角色详情：已绑权限组、组内权限的去重聚合，以及实际生效的权限子集
type RoleDetailOutput struct {
	RoleItem
	GroupIDs               dto.JSONInt64Slice `json:"groupIds"`
	PermissionIDs          dto.JSONInt64Slice `json:"permissionIds"`
	EffectivePermissionIDs dto.JSONInt64Slice `json:"effectivePermissionIds"`
}

// CreateRoleInput 创建角色入参
type CreateRoleInput struct {
	Code       string `json:"code"`
	Name       string `json:"name"`
	Remark     string `json:"remark"`
	OperatorID int64  `json:"-"`

	// IdempotencyKey 来自请求头 X-Idempotency-Key；为空时不做幂等保护
	IdempotencyKey string `json:"-"`
}

// UpdateRoleInput 更新角色入参；编码不可变，启停走独立接口
type UpdateRoleInput struct {
	ID         dto.JSONInt64 `json:"id"`
	Name       string        `json:"name"`
	Remark     string        `json:"remark"`
	OperatorID int64         `json:"-"`
}

// DeleteRoleInput 删除角色入参
type DeleteRoleInput struct {
	ID         dto.JSONInt64 `json:"id"`
	OperatorID int64         `json:"-"`
}

// SetRoleStatusInput 角色启停入参
type SetRoleStatusInput struct {
	ID         dto.JSONInt64    `json:"id"`
	Status     rbacenums.Status `json:"status"`
	OperatorID int64            `json:"-"`
}

// BindRoleGroupsInput 角色权限组绑定入参
type BindRoleGroupsInput struct {
	RoleID     dto.JSONInt64      `json:"roleId"`
	GroupIDs   dto.JSONInt64Slice `json:"groupIds"`
	OperatorID int64              `json:"-"`
}

// PagePermissionGroupsInput 权限组分页入参
type PagePermissionGroupsInput struct {
	dto.PageInput
	Keyword string           `json:"keyword"`
	Status  rbacenums.Status `json:"status"`
}

// PermissionGroupItem 权限组列表项
type PermissionGroupItem struct {
	ID         dto.JSONInt64    `json:"id"`
	Code       string           `json:"code"`
	Name       string           `json:"name"`
	Status     rbacenums.Status `json:"status"`
	Remark     string           `json:"remark"`
	CreateTime int64            `json:"createTime"`
	UpdateTime int64            `json:"updateTime"`
}

// PermissionGroupDetailOutput 权限组详情（含已绑权限 ID）
type PermissionGroupDetailOutput struct {
	PermissionGroupItem
	PermissionIDs dto.JSONInt64Slice `json:"permissionIds"`
}

// CreatePermissionGroupInput 创建权限组入参
type CreatePermissionGroupInput struct {
	Code       string `json:"code"`
	Name       string `json:"name"`
	Remark     string `json:"remark"`
	OperatorID int64  `json:"-"`

	// IdempotencyKey 来自请求头 X-Idempotency-Key；为空时不做幂等保护
	IdempotencyKey string `json:"-"`
}

// UpdatePermissionGroupInput 更新权限组入参；编码不可变，启停走独立接口
type UpdatePermissionGroupInput struct {
	ID         dto.JSONInt64 `json:"id"`
	Name       string        `json:"name"`
	Remark     string        `json:"remark"`
	OperatorID int64         `json:"-"`
}

// DeletePermissionGroupInput 删除权限组入参
type DeletePermissionGroupInput struct {
	ID         dto.JSONInt64 `json:"id"`
	OperatorID int64         `json:"-"`
}

// SetPermissionGroupStatusInput 权限组启停入参
type SetPermissionGroupStatusInput struct {
	ID         dto.JSONInt64    `json:"id"`
	Status     rbacenums.Status `json:"status"`
	OperatorID int64            `json:"-"`
}

// BindGroupPermissionsInput 权限组权限绑定入参
type BindGroupPermissionsInput struct {
	GroupID       dto.JSONInt64      `json:"groupId"`
	PermissionIDs dto.JSONInt64Slice `json:"permissionIds"`
	OperatorID    int64              `json:"-"`
}

// PagePermissionsInput 权限分页入参
type PagePermissionsInput struct {
	dto.PageInput
	Keyword string                   `json:"keyword"`
	Type    rbacenums.PermissionType `json:"type"`
	Status  rbacenums.Status         `json:"status"`
}

// PermissionItem 权限列表项
type PermissionItem struct {
	ID         dto.JSONInt64            `json:"id"`
	Code       string                   `json:"code"`
	Name       string                   `json:"name"`
	Type       rbacenums.PermissionType `json:"type"`
	UIPath     string                   `json:"uiPath,omitempty"`
	HTTPMethod string                   `json:"httpMethod,omitempty"`
	HTTPPath   string                   `json:"httpPath,omitempty"`
	Status     rbacenums.Status         `json:"status"`
	Remark     string                   `json:"remark"`
	CreateTime int64                    `json:"createTime"`
	UpdateTime int64                    `json:"updateTime"`
}

// CreatePermissionInput 创建权限入参
type CreatePermissionInput struct {
	Code       string                   `json:"code"`
	Name       string                   `json:"name"`
	Type       rbacenums.PermissionType `json:"type"`
	UIPath     string                   `json:"uiPath"`
	HTTPMethod string                   `json:"httpMethod"`
	HTTPPath   string                   `json:"httpPath"`
	Remark     string                   `json:"remark"`
	OperatorID int64                    `json:"-"`

	// IdempotencyKey 来自请求头 X-Idempotency-Key；为空时不做幂等保护
	IdempotencyKey string `json:"-"`
}

// UpdatePermissionInput 更新权限入参；编码与类型不可变
type UpdatePermissionInput struct {
	ID         dto.JSONInt64 `json:"id"`
	Name       string        `json:"name"`
	UIPath     string        `json:"uiPath"`
	HTTPMethod string        `json:"httpMethod"`
	HTTPPath   string        `json:"httpPath"`
	Remark     string        `json:"remark"`
	OperatorID int64         `json:"-"`
}

// DeletePermissionInput 删除权限入参
type DeletePermissionInput struct {
	ID         dto.JSONInt64 `json:"id"`
	OperatorID int64         `json:"-"`
}

// SetPermissionStatusInput 权限启停入参
type SetPermissionStatusInput struct {
	ID         dto.JSONInt64    `json:"id"`
	Status     rbacenums.Status `json:"status"`
	OperatorID int64            `json:"-"`
}

// UserRolesOutput 用户角色绑定视图
type UserRolesOutput struct {
	Roles   []RoleItem         `json:"roles"`
	RoleIDs dto.JSONInt64Slice `json:"roleIds"`
}

// BindUserRolesInput 用户角色绑定入参
type BindUserRolesInput struct {
	UserID     dto.JSONInt64      `json:"userId"`
	RoleIDs    dto.JSONInt64Slice `json:"roleIds"`
	OperatorID int64              `json:"-"`
}

// CacheRefreshOutput 鉴权缓存刷新视图
type CacheRefreshOutput struct {
	Version              string `json:"version"`
	BuiltAt              int64  `json:"builtAt"`
	RoleCount            int    `json:"roleCount"`
	PermissionCount      int    `json:"permissionCount"`
	PermissionGroupCount int    `json:"permissionGroupCount"`
	RelationCount        int    `json:"relationCount"`
	DurationMS           int64  `json:"durationMs"`
}

// ToRoleItem 将角色实体转换为列表项
func ToRoleItem(role *rbacentity.Role) RoleItem {
	return RoleItem{
		ID:         dto.JSONInt64(role.ID),
		Code:       role.Code,
		Name:       role.Name,
		Builtin:    role.Builtin,
		Status:     role.Status,
		Remark:     role.Remark,
		CreateTime: role.CreateTime,
		UpdateTime: role.UpdateTime,
	}
}

// ToRoleDetailOutput 将角色详情实体转换为出参
func ToRoleDetailOutput(detail *rbacentity.RoleDetail) *RoleDetailOutput {
	return &RoleDetailOutput{
		RoleItem:               ToRoleItem(detail.Role),
		GroupIDs:               support.NonNilIDs(dto.NewJSONInt64Slice(detail.GroupIDs)),
		PermissionIDs:          support.NonNilIDs(dto.NewJSONInt64Slice(detail.PermissionIDs)),
		EffectivePermissionIDs: support.NonNilIDs(dto.NewJSONInt64Slice(detail.EffectivePermissionIDs)),
	}
}

// ToPermissionItem 将权限实体转换为列表项
func ToPermissionItem(permission *rbacentity.Permission) PermissionItem {
	return PermissionItem{
		ID:         dto.JSONInt64(permission.ID),
		Code:       permission.Code,
		Name:       permission.Name,
		Type:       permission.Type,
		UIPath:     permission.UIPath,
		HTTPMethod: permission.HTTPMethod,
		HTTPPath:   permission.HTTPPath,
		Status:     permission.Status,
		Remark:     permission.Remark,
		CreateTime: permission.CreateTime,
		UpdateTime: permission.UpdateTime,
	}
}

// ToPermissionGroupItem 将权限组实体转换为列表项
func ToPermissionGroupItem(group *rbacentity.PermissionGroup) PermissionGroupItem {
	return PermissionGroupItem{
		ID:         dto.JSONInt64(group.ID),
		Code:       group.Code,
		Name:       group.Name,
		Status:     group.Status,
		Remark:     group.Remark,
		CreateTime: group.CreateTime,
		UpdateTime: group.UpdateTime,
	}
}

// ToPermissionGroupDetailOutput 将权限组详情实体转换为出参
func ToPermissionGroupDetailOutput(detail *rbacentity.PermissionGroupDetail) *PermissionGroupDetailOutput {
	return &PermissionGroupDetailOutput{
		PermissionGroupItem: ToPermissionGroupItem(detail.Group),
		PermissionIDs:       support.NonNilIDs(dto.NewJSONInt64Slice(detail.PermissionIDs)),
	}
}

// ToUserRolesOutput 将用户角色查询结果转换为出参
func ToUserRolesOutput(out *rbacoutput.UserRolesOutput) *UserRolesOutput {
	roles := make([]RoleItem, 0, len(out.Roles))
	for _, role := range out.Roles {
		roles = append(roles, ToRoleItem(role))
	}
	return &UserRolesOutput{
		Roles:   roles,
		RoleIDs: support.NonNilIDs(dto.NewJSONInt64Slice(out.RoleIDs)),
	}
}

// ToCacheRefreshOutput 将鉴权缓存刷新结果转换为出参
func ToCacheRefreshOutput(out *rbacoutput.CacheRefreshOutput) *CacheRefreshOutput {
	return &CacheRefreshOutput{
		Version:              out.Version,
		BuiltAt:              out.BuiltAt,
		RoleCount:            out.RoleCount,
		PermissionCount:      out.PermissionCount,
		PermissionGroupCount: out.PermissionGroupCount,
		RelationCount:        out.RelationCount,
		DurationMS:           out.DurationMS,
	}
}
