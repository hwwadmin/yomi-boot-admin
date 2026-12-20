// Package auth 认证相关编排
package auth

import (
	"context"
	"time"
	"yomi-admin-backend/apps/server/internal/support/audit"
	"yomi-admin-backend/apps/server/internal/view"
	"yomi-admin-backend/domains/user/service_contract"

	loginguard "yomi-admin-backend/apps/server/internal/support/loginguard"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"
	userenums "yomi-admin-backend/domains/user/pkg/shared/enums"
	userinput "yomi-admin-backend/domains/user/pkg/shared/input"

	"github.com/hwwadmin/yomi-boot/component/common/token"
	"github.com/hwwadmin/yomi-boot/component/core/bc/passwd"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
	"github.com/hwwadmin/yomi-boot/component/core/logger"
)

const (
	// maxLoginUsernameBytes 与用户表 username 列宽（VARCHAR(64)）一致
	maxLoginUsernameBytes = 64
	// maxUserAgentBytes 是写入令牌上下文的 User-Agent 上限，避免异常长头撑大会话快照
	maxUserAgentBytes = 512
	// issuedTokenRevokeTimeout 是登录复核失败后回滚已签发令牌的超时时间
	issuedTokenRevokeTimeout = 2 * time.Second
)

// captchaVerifier 校验登录图像验证码
type captchaVerifier interface {
	Verify(ctx context.Context, id, code string) error
}

// loginGuard 负责登录失败预算与临时锁定
type loginGuard interface {
	BeforeAttempt(ctx context.Context, account, clientIP string) (loginguard.Decision, error)
	ReserveAttempt(ctx context.Context, account, clientIP string) (loginguard.Decision, error)
	ReleaseAttempt(ctx context.Context, account, clientIP string) error
	RecordFailure(ctx context.Context, account, clientIP string) (loginguard.Decision, error)
	RecordSuccess(ctx context.Context, account, clientIP string) error
}

// LoginUsecase 登录编排：限流锁定 + 验证码 + 领域鉴权 + 聚合权限 + 签发 Token
type LoginUsecase struct {
	users   service_contract.UserService
	auth    rbaccontract.RbacAuthService
	token   token.TokenService
	captcha captchaVerifier
	guard   loginGuard
	audit   audit.Recorder
}

// NewLoginUsecase 创建登录用例
func NewLoginUsecase(
	users service_contract.UserService,
	auth rbaccontract.RbacAuthService,
	tokenService token.TokenService,
	captcha captchaVerifier,
	guard loginGuard,
	recorder audit.Recorder,
) *LoginUsecase {
	return &LoginUsecase{users: users, auth: auth, token: tokenService, captcha: captcha, guard: guard, audit: recorder}
}

// validateLoginInput 限制登录入参长度：超长输入直接拒绝，不进入限流、领域层与数据库。
//
// 用户名上限与用户表列宽一致；密码上限取自 bcrypt 的 72 字节（超过必然校验失败）。
// 空值仍由领域层按凭证错误处理，这里只拦长度。
func validateLoginInput(in *view.LoginInput) error {
	if len(in.Username) > maxLoginUsernameBytes || len(in.Password) > passwd.MaxPasswordBytes {
		return errors.Sentinel(service_contract.ErrInvalidInput)
	}
	return nil
}

// Execute 编排登录并记录登录审计
func (uc *LoginUsecase) Execute(ctx context.Context, in *view.LoginInput, clientIP, userAgent string) (*view.LoginOutput, error) {
	start := audit.Spec{
		Event:    audit.EventLogin,
		Operator: audit.Operator{Name: in.Username},
		ClientIP: clientIP,
	}
	finish := func(out *view.LoginOutput, _ error) audit.Spec {
		operator := audit.Operator{Name: in.Username}
		if out != nil && out.User != nil {
			operator = audit.Operator{ID: out.User.ID.Int64(), Name: out.User.Username}
		}
		return audit.Spec{Event: audit.EventLogin, Operator: operator, ClientIP: clientIP}
	}
	return audit.Run(ctx, uc.audit, start, finish, func(ctx context.Context) (*view.LoginOutput, error) {
		return uc.login(ctx, in, clientIP, userAgent)
	})
}

// login 执行登录编排主体
func (uc *LoginUsecase) login(ctx context.Context, in *view.LoginInput, clientIP, userAgent string) (*view.LoginOutput, error) {
	if err := validateLoginInput(in); err != nil {
		return nil, err
	}
	decision, err := uc.guard.BeforeAttempt(ctx, in.Username, clientIP)
	if err != nil {
		return nil, errors.WrapBiz(err, ErrLoginGuardUnavailable.Code, ErrLoginGuardUnavailable.Message)
	}
	switch decision.Outcome {
	case loginguard.OutcomeRateLimited:
		return nil, errors.Sentinel(ErrLoginRateLimited)
	case loginguard.OutcomeLocked:
		return nil, loginLockedError(decision.RetryAfter)
	}

	if err := uc.captcha.Verify(ctx, in.CaptchaID, in.CaptchaCode); err != nil {
		return nil, err
	}

	// 验密前先原子预占失败预算：锁定检查与占位在同一脚本内完成，
	// 并发请求无法同时越过阈值，验证码通过后的验密次数被严格限制。
	reservation, err := uc.guard.ReserveAttempt(ctx, in.Username, clientIP)
	if err != nil {
		return nil, errors.WrapBiz(err, ErrLoginGuardUnavailable.Code, ErrLoginGuardUnavailable.Message)
	}
	switch reservation.Outcome {
	case loginguard.OutcomeRateLimited:
		return nil, errors.Sentinel(ErrLoginRateLimited)
	case loginguard.OutcomeLocked:
		return nil, loginLockedError(reservation.RetryAfter)
	}

	out, err := uc.users.Authenticate(ctx, &userinput.AuthenticateInput{
		Username: in.Username,
		Password: in.Password,
	})
	if err != nil {
		switch {
		case errors.Is(err, service_contract.ErrInvalidCredential):
			// 预占转为正式失败计数
			failure, guardErr := uc.guard.RecordFailure(ctx, in.Username, clientIP)
			if guardErr != nil {
				logger.Warn(ctx, "记录登录失败计数失败", "error", guardErr)
			} else if failure.Outcome == loginguard.OutcomeLocked {
				return nil, loginLockedError(failure.RetryAfter)
			}
		case errors.Is(err, service_contract.ErrUserDisabled):
			// 密码正确但账号被禁用，不计失败；释放预占并清空该账号的历史失败计数
			if guardErr := uc.guard.RecordSuccess(ctx, in.Username, clientIP); guardErr != nil {
				logger.Warn(ctx, "清空账号登录失败计数失败", "error", guardErr)
			}
		default:
			// 非凭证错误不改变预算，只释放预占
			uc.releaseReservation(ctx, in.Username, clientIP)
		}
		return nil, err
	}

	identity, err := buildIdentityView(ctx, out.User, uc.auth)
	if err != nil {
		uc.releaseReservation(ctx, in.Username, clientIP)
		return nil, err
	}

	session := &token.TokenSession{
		UserID:     out.User.ID,
		ClientType: "admin",
		LoginIP:    clientIP,
	}
	session.SetContextValue("username", out.User.Username)
	session.SetContextValue("nickname", out.User.Nickname)
	session.SetContextValue("user_agent", truncateUserAgent(userAgent))

	tokenValue, err := uc.token.Issue(ctx, session)
	if err != nil {
		uc.releaseReservation(ctx, in.Username, clientIP)
		return nil, errors.Wrap(err, "签发令牌失败")
	}

	if checkErr := uc.checkIssuedUser(ctx, out.User.ID); checkErr != nil {
		uc.revokeIssuedToken(ctx, tokenValue)
		if errors.Is(checkErr, service_contract.ErrUserDisabled) {
			if guardErr := uc.guard.RecordSuccess(ctx, in.Username, clientIP); guardErr != nil {
				logger.Warn(ctx, "清空账号登录失败计数失败", "error", guardErr)
			}
		} else {
			uc.releaseReservation(ctx, in.Username, clientIP)
		}
		return nil, checkErr
	}

	// 整条登录链路成功后才清空失败预算：聚合权限或签发令牌失败时保留计数，
	// 下一次尝试仍受既有预算约束。清零失败只记日志，不影响登录返回。
	if err := uc.guard.RecordSuccess(ctx, in.Username, clientIP); err != nil {
		logger.Warn(ctx, "清空账号登录失败计数失败", "error", err)
	}

	return &view.LoginOutput{Token: tokenValue, User: identity}, nil
}

// checkIssuedUser 在签发令牌后复核用户仍为启用状态，避免与禁用/删除并发竞态
func (uc *LoginUsecase) checkIssuedUser(ctx context.Context, userID int64) error {
	user, err := uc.users.GetByID(ctx, userID)
	if err != nil {
		if errors.Is(err, service_contract.ErrUserNotFound) {
			return errors.Sentinel(service_contract.ErrInvalidCredential)
		}
		return errors.Wrap(err, "复核登录用户状态失败")
	}
	if user == nil || user.Status != userenums.UserStatusEnabled {
		return errors.Sentinel(service_contract.ErrUserDisabled)
	}
	return nil
}

// revokeIssuedToken 撤销刚签发但复核未通过的令牌
func (uc *LoginUsecase) revokeIssuedToken(ctx context.Context, tokenValue string) {
	revokeCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), issuedTokenRevokeTimeout)
	defer cancel()
	if err := uc.token.Revoke(revokeCtx, tokenValue); err != nil {
		logger.Warn(ctx, "回滚已签发登录令牌失败", "error", err)
	}
}

// releaseReservation 释放失败预算预占；仅用于不走失败计数、也不清空预算的出口
func (uc *LoginUsecase) releaseReservation(ctx context.Context, account, clientIP string) {
	if err := uc.guard.ReleaseAttempt(ctx, account, clientIP); err != nil {
		logger.Warn(ctx, "释放登录失败预算预占失败", "error", err)
	}
}

// truncateUserAgent 按字节截断 User-Agent；仅用于会话展示，不参与鉴权判断
func truncateUserAgent(userAgent string) string {
	if len(userAgent) <= maxUserAgentBytes {
		return userAgent
	}
	return userAgent[:maxUserAgentBytes]
}
