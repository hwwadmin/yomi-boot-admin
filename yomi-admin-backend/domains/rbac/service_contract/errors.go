// Package service_contract RBAC 域服务契约
package service_contract

import "github.com/hwwadmin/yomi-boot/errs"

var (
	// ErrPermissionDenied 没有访问权限
	ErrPermissionDenied = errs.NewBiz("ADMIN_PERMISSION_DENIED", "没有访问权限")
	// ErrRoleNotFound 角色不存在
	ErrRoleNotFound = errs.NewBiz("ADMIN_ROLE_NOT_FOUND", "角色不存在")
	// ErrPermissionNotFound 权限不存在
	ErrPermissionNotFound = errs.NewBiz("ADMIN_PERMISSION_NOT_FOUND", "权限不存在")
	// ErrPermissionGroupNotFound 权限组不存在
	ErrPermissionGroupNotFound = errs.NewBiz("ADMIN_PERMISSION_GROUP_NOT_FOUND", "权限组不存在")
	// ErrRoleCodeExists 角色编码已存在
	ErrRoleCodeExists = errs.NewBiz("ADMIN_ROLE_CODE_EXISTS", "角色编码已存在")
	// ErrPermissionGroupCodeExists 权限组编码已存在
	ErrPermissionGroupCodeExists = errs.NewBiz("ADMIN_PERMISSION_GROUP_CODE_EXISTS", "权限组编码已存在")
	// ErrPermissionCodeExists 权限编码已存在
	ErrPermissionCodeExists = errs.NewBiz("ADMIN_PERMISSION_CODE_EXISTS", "权限编码已存在")
	// ErrPermissionResourceExists 权限资源已存在
	ErrPermissionResourceExists = errs.NewBiz("ADMIN_PERMISSION_RESOURCE_EXISTS", "权限资源已存在")
	// ErrRoleBoundToUsers 角色仍被用户绑定
	ErrRoleBoundToUsers = errs.NewBiz("ADMIN_ROLE_BOUND_TO_USERS", "角色已绑定用户，无法删除")
	// ErrPermissionGroupBoundToRoles 权限组仍被角色绑定
	ErrPermissionGroupBoundToRoles = errs.NewBiz("ADMIN_PERMISSION_GROUP_BOUND_TO_ROLES", "权限组已绑定角色，无法删除")
	// ErrBuiltinRoleImmutable 内置角色不允许变更或删除
	ErrBuiltinRoleImmutable = errs.NewBiz("ADMIN_BUILTIN_ROLE_IMMUTABLE", "内置角色不允许变更或删除")
	// ErrRelatedDisabled 绑定给用户的角色已停用；权限组与权限允许先绑后启用，不再报此错误
	ErrRelatedDisabled = errs.NewBiz("ADMIN_RELATED_DISABLED", "绑定的角色已停用，请先启用该角色或从选择中移除")
	// ErrInvalidInput 参数不合法
	ErrInvalidInput = errs.NewBiz("ADMIN_INVALID_INPUT", "参数不合法")
	// ErrCacheDisabled 鉴权缓存未启用
	ErrCacheDisabled = errs.NewBiz("ADMIN_CACHE_DISABLED", "鉴权缓存未启用")
	// ErrCacheRefreshBusy 鉴权缓存正在刷新
	ErrCacheRefreshBusy = errs.NewBiz("ADMIN_CACHE_REFRESH_BUSY", "鉴权缓存正在刷新，请稍后重试")
	// ErrCacheTooLarge 鉴权缓存体积超过上限
	ErrCacheTooLarge = errs.NewBiz("ADMIN_CACHE_TOO_LARGE", "鉴权缓存体积超过上限")
)
