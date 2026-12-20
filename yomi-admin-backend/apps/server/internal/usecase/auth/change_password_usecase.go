// Package auth 认证相关编排
package auth

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"strconv"
	"strings"
	"time"
	"yomi-admin-backend/apps/server/internal/support"
	"yomi-admin-backend/apps/server/internal/support/audit"
	"yomi-admin-backend/apps/server/internal/view"
	"yomi-admin-backend/domains/user/service_contract"

	userinput "yomi-admin-backend/domains/user/pkg/shared/input"

	dbtx "github.com/hwwadmin/yomi-boot/component/common/db/tx"
	frameworkidem "github.com/hwwadmin/yomi-boot/component/common/idempotency"
	"github.com/hwwadmin/yomi-boot/component/common/redisratelimit"
	"github.com/hwwadmin/yomi-boot/component/common/token"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
	"github.com/hwwadmin/yomi-boot/component/core/logger"
	sharederr "github.com/hwwadmin/yomi-boot/component/core/shared/error"
)

// OperationChangePassword 是改密的幂等操作类型
const OperationChangePassword = "CHANGE_PASSWORD"

const (
	changePasswordUserRateLimitPrefix = "password:change:user:"
	changePasswordIPRateLimitPrefix   = "password:change:ip:"
	changePasswordUserMaxAttempts     = 5
	changePasswordUserWindow          = 5 * time.Minute
	changePasswordIPMaxAttempts       = 20
	changePasswordIPWindow            = 5 * time.Minute
)

// ChangePasswordUsecase 修改当前登录用户密码：校验原密码 + 更新密码 + 撤销该用户全部令牌
type ChangePasswordUsecase struct {
	users   service_contract.UserService
	token   token.TokenService
	idem    *frameworkidem.Guard
	tx      dbtx.Runner
	audit   audit.Recorder
	limiter redisratelimit.LimitService
	replay  support.IdempotencyReplayChecker
}

// NewChangePasswordUsecase 创建修改密码用例
func NewChangePasswordUsecase(
	users service_contract.UserService,
	tokenService token.TokenService,
	idem *frameworkidem.Guard,
	tx dbtx.Runner,
	recorder audit.Recorder,
	limiter redisratelimit.LimitService,
	replay support.IdempotencyReplayChecker,
) *ChangePasswordUsecase {
	return &ChangePasswordUsecase{
		users: users, token: tokenService, idem: idem, tx: tx,
		audit: recorder, limiter: limiter, replay: replay,
	}
}

// Execute 在频率限制、幂等保护与事务内修改当前登录用户的密码；成功后该账号所有会话失效
func (uc *ChangePasswordUsecase) Execute(
	ctx context.Context,
	in *view.ChangePasswordInput,
	operatorID int64,
	clientIP string,
) error {
	if operatorID <= 0 {
		return errors.Sentinel(sharederr.ErrInvalidInput)
	}
	key, err := support.IdempotencyKey(in.IdempotencyKey, OperationChangePassword)
	if err != nil {
		return err
	}
	if err := uc.checkRateLimit(ctx, operatorID, clientIP); err != nil {
		return err
	}

	verifyErr := uc.users.VerifyPasswordChange(ctx, &userinput.ChangePasswordInput{
		ID:          operatorID,
		OldPassword: in.OldPassword,
		NewPassword: in.NewPassword,
	})
	if verifyErr != nil {
		if uc.isIdempotentReplay(ctx, key) {
			return nil
		}
		start := uc.auditSpec(ctx, clientIP)
		return audit.RunVoid(ctx, uc.audit, start, func(error) audit.Spec {
			return start
		}, func(context.Context) error {
			return verifyErr
		})
	}

	start := uc.auditSpec(ctx, clientIP)
	_, err = support.RunIdempotent(uc.idem, uc.tx, ctx, key, func(txCtx context.Context) (struct{}, error) {
		return struct{}{}, audit.RunVoid(txCtx, uc.audit, start, func(error) audit.Spec {
			return start
		}, func(ctx context.Context) error {
			return uc.changePassword(ctx, in, operatorID)
		})
	})
	return err
}

func (uc *ChangePasswordUsecase) auditSpec(ctx context.Context, clientIP string) audit.Spec {
	return audit.Spec{
		Event:    audit.EventChangePassword,
		Operator: audit.OperatorFromContext(ctx),
		ClientIP: clientIP,
	}
}

// changePassword 写入新密码并撤销全部令牌
func (uc *ChangePasswordUsecase) changePassword(ctx context.Context, in *view.ChangePasswordInput, operatorID int64) error {
	if err := uc.users.UpdatePassword(ctx, &userinput.UpdatePasswordInput{
		ID:          operatorID,
		NewPassword: in.NewPassword,
		OperatorID:  operatorID,
	}); err != nil {
		return err
	}

	if err := support.RevokeUserTokens(ctx, uc.token, operatorID); err != nil {
		return errors.WrapBiz(err, support.ErrPasswordChangeTokenRevokeFailed.Code,
			support.ErrPasswordChangeTokenRevokeFailed.Message)
	}
	return nil
}

// isIdempotentReplay 判断幂等键是否已完成，命中时视为重放并跳过原密码校验
func (uc *ChangePasswordUsecase) isIdempotentReplay(ctx context.Context, key frameworkidem.Key) bool {
	if key.BizID == "" || uc.replay == nil {
		return false
	}
	completed, err := uc.replay.Completed(ctx, key)
	if err != nil {
		logger.Warn(ctx, "查询改密幂等记录失败", "error", err)
		return false
	}
	return completed
}

// checkRateLimit 限制同一用户及同一 IP 的改密请求频率
func (uc *ChangePasswordUsecase) checkRateLimit(ctx context.Context, operatorID int64, clientIP string) error {
	if uc.limiter == nil {
		return errors.New("auth: 改密限流器未初始化")
	}
	checks := []struct {
		key  string
		rule redisratelimit.Rule
	}{
		{key: changePasswordUserRateLimitKey(operatorID), rule: redisratelimit.Rule{Limit: changePasswordUserMaxAttempts, Window: changePasswordUserWindow}},
		{key: changePasswordIPRateLimitKey(clientIP), rule: redisratelimit.Rule{Limit: changePasswordIPMaxAttempts, Window: changePasswordIPWindow}},
	}
	for _, check := range checks {
		if err := uc.limiter.Allow(ctx, check.key, check.rule); err != nil {
			if errors.Is(err, redisratelimit.ErrRateLimited) {
				return errors.Sentinel(ErrChangePasswordRateLimited)
			}
			return errors.Wrap(err, "改密频率限制检查失败")
		}
	}
	return nil
}

func changePasswordUserRateLimitKey(operatorID int64) string {
	return changePasswordUserRateLimitPrefix + strconv.FormatInt(operatorID, 10)
}

func changePasswordIPRateLimitKey(clientIP string) string {
	ip := strings.TrimSpace(clientIP)
	if ip == "" {
		ip = "unknown"
	}
	sum := sha256.Sum256([]byte(ip))
	return changePasswordIPRateLimitPrefix + hex.EncodeToString(sum[:8])
}
