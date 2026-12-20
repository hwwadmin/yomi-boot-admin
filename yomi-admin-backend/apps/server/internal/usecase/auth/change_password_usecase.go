// Package auth 认证相关编排
package auth

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support"
	"yomi-admin-backend/apps/server/internal/support/audit"
	"yomi-admin-backend/apps/server/internal/view"
	"yomi-admin-backend/domains/user/service_contract"

	userinput "yomi-admin-backend/domains/user/pkg/shared/input"

	dbtx "github.com/hwwadmin/yomi-boot/component/common/db/tx"
	frameworkidem "github.com/hwwadmin/yomi-boot/component/common/idempotency"
	"github.com/hwwadmin/yomi-boot/component/common/token"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
	sharederr "github.com/hwwadmin/yomi-boot/component/core/shared/error"
)

// OperationChangePassword 是改密的幂等操作类型
const OperationChangePassword = "CHANGE_PASSWORD"

// ChangePasswordUsecase 修改当前登录用户密码：校验原密码 + 更新密码 + 撤销该用户全部令牌
type ChangePasswordUsecase struct {
	users service_contract.UserService
	token token.TokenService
	idem  *frameworkidem.Guard
	tx    dbtx.Runner
	audit audit.Recorder
}

// NewChangePasswordUsecase 创建修改密码用例
func NewChangePasswordUsecase(
	users service_contract.UserService,
	tokenService token.TokenService,
	idem *frameworkidem.Guard,
	tx dbtx.Runner,
	recorder audit.Recorder,
) *ChangePasswordUsecase {
	return &ChangePasswordUsecase{users: users, token: tokenService, idem: idem, tx: tx, audit: recorder}
}

// Execute 在幂等保护、事务与审计内修改当前登录用户的密码；成功后该账号所有会话失效
func (uc *ChangePasswordUsecase) Execute(
	ctx context.Context,
	in *view.ChangePasswordInput,
	operatorID int64,
	clientIP string,
) error {
	key, err := support.IdempotencyKey(in.IdempotencyKey, OperationChangePassword)
	if err != nil {
		return err
	}

	start := audit.Spec{
		Event:    audit.EventChangePassword,
		Operator: audit.OperatorFromContext(ctx),
		ClientIP: clientIP,
	}
	_, err = support.RunIdempotent(uc.idem, uc.tx, ctx, key, func(txCtx context.Context) (struct{}, error) {
		return struct{}{}, audit.RunVoid(txCtx, uc.audit, start, func(error) audit.Spec {
			return start
		}, func(ctx context.Context) error {
			return uc.changePassword(ctx, in, operatorID)
		})
	})
	return err
}

// changePassword 修改密码并撤销全部令牌
func (uc *ChangePasswordUsecase) changePassword(ctx context.Context, in *view.ChangePasswordInput, operatorID int64) error {
	if operatorID <= 0 {
		return errors.Sentinel(sharederr.ErrInvalidInput)
	}

	if err := uc.users.ChangePassword(ctx, &userinput.ChangePasswordInput{
		ID:          operatorID,
		OldPassword: in.OldPassword,
		NewPassword: in.NewPassword,
	}); err != nil {
		return err
	}

	if err := support.RevokeUserTokens(ctx, uc.token, operatorID); err != nil {
		return errors.WrapBiz(err, support.ErrPasswordChangeTokenRevokeFailed.Code,
			support.ErrPasswordChangeTokenRevokeFailed.Message)
	}
	return nil
}
