// Package service_contract 用户域服务契约
package service_contract

import (
	"context"
	"yomi-admin-backend/domains/user/pkg/shared/entity"
	"yomi-admin-backend/domains/user/pkg/shared/input"
	"yomi-admin-backend/domains/user/pkg/shared/output"
)

// UserService 用户领域服务
type UserService interface {
	// Authenticate 校验账号密码，返回用户实体（不含 Token）
	Authenticate(ctx context.Context, in *input.AuthenticateInput) (*output.AuthenticateOutput, error)
	// GetByID 按用户 ID 查询
	GetByID(ctx context.Context, id int64) (*entity.User, error)
	// Page 分页查询用户
	Page(ctx context.Context, in *input.PageUsersInput) (*output.PageUsersOutput, error)
	// Create 创建用户
	Create(ctx context.Context, in *input.CreateUserInput) (*entity.User, error)
	// Update 更新用户资料与状态；调用方负责最后一名超管与自操作校验
	Update(ctx context.Context, in *input.UpdateUserInput) error
	// UpdateProfile 更新用户自身资料（昵称/邮箱/手机号），不改变用户名与状态
	UpdateProfile(ctx context.Context, in *input.UpdateProfileInput) (*entity.User, error)
	// Delete 软删除用户；调用方负责最后一名超管与自操作校验
	Delete(ctx context.Context, in *input.DeleteUserInput) error
	// VerifyPasswordChange 校验改密入参与原密码，不写库
	VerifyPasswordChange(ctx context.Context, in *input.ChangePasswordInput) error
	// UpdatePassword 校验并写入新密码；调用方负责撤销该用户的登录令牌
	UpdatePassword(ctx context.Context, in *input.UpdatePasswordInput) error
	// ResetPassword 直接重置密码（不需要原密码）；调用方负责权限校验与撤销该用户的登录令牌
	ResetPassword(ctx context.Context, in *input.ResetPasswordInput) error
	// GetNamesByIDs 按用户 ID 批量取用户名（供其他域的列表回填）；不存在或已软删除的 ID 不出现在结果里
	GetNamesByIDs(ctx context.Context, ids []int64) (map[int64]string, error)
}
