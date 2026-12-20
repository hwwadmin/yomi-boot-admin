package user

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support"
	"yomi-admin-backend/apps/server/internal/support/audit"
	"yomi-admin-backend/apps/server/internal/view"
	"yomi-admin-backend/domains/user/service_contract"

	userinput "yomi-admin-backend/domains/user/pkg/shared/input"

	"github.com/hwwadmin/yomi-boot/component/common/token"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// resetPasswordGuard 判断操作者能否重置他人密码
type resetPasswordGuard interface {
	// EnsureCanResetPassword 只有启用态超管可以重置他人密码
	EnsureCanResetPassword(ctx context.Context, operatorID int64) error
}

// ResetUserPasswordUsecase 超级管理员重置他人密码编排
type ResetUserPasswordUsecase struct {
	users service_contract.UserService
	guard resetPasswordGuard
	token token.TokenService
	audit audit.Recorder
}

// NewResetUserPasswordUsecase 创建重置密码用例
func NewResetUserPasswordUsecase(
	users service_contract.UserService,
	guard resetPasswordGuard,
	tokenService token.TokenService,
	recorder audit.Recorder,
) *ResetUserPasswordUsecase {
	return &ResetUserPasswordUsecase{users: users, guard: guard, token: tokenService, audit: recorder}
}

// Execute 重置目标用户密码并撤销其全部令牌，同时记录重置密码审计
func (uc *ResetUserPasswordUsecase) Execute(ctx context.Context, in *view.ResetUserPasswordInput, clientIP string) error {
	start := audit.Spec{
		Event:    audit.EventResetPassword,
		Operator: audit.OperatorFromContext(ctx),
		ClientIP: clientIP,
		Target:   audit.Target{Type: audit.TargetTypeUser, ID: in.ID.Int64()},
	}
	return audit.RunVoid(ctx, uc.audit, start, func(error) audit.Spec {
		return start
	}, func(ctx context.Context) error {
		return uc.resetPassword(ctx, in)
	})
}

// resetPassword 重置目标用户密码并撤销其全部令牌
func (uc *ResetUserPasswordUsecase) resetPassword(ctx context.Context, in *view.ResetUserPasswordInput) error {
	id := in.ID.Int64()
	if id <= 0 {
		return errors.Sentinel(service_contract.ErrInvalidInput)
	}
	if id == in.OperatorID {
		return support.ErrCannotOperateSelf
	}
	if err := uc.guard.EnsureCanResetPassword(ctx, in.OperatorID); err != nil {
		return err
	}

	if err := uc.users.ResetPassword(ctx, &userinput.ResetPasswordInput{
		ID:          id,
		NewPassword: in.NewPassword,
		OperatorID:  in.OperatorID,
	}); err != nil {
		return err
	}
	return support.RevokeUserTokens(ctx, uc.token, id)
}
