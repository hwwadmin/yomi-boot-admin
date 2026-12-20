package auth

import (
	"context"
	"testing"
	"yomi-admin-backend/apps/server/internal/support"
	"yomi-admin-backend/apps/server/internal/support/audit"
	"yomi-admin-backend/apps/server/internal/view"
	"yomi-admin-backend/domains/user/service_contract"

	userinput "yomi-admin-backend/domains/user/pkg/shared/input"

	frameworkidem "github.com/hwwadmin/yomi-boot/component/common/idempotency"
	"github.com/hwwadmin/yomi-boot/component/common/redisratelimit"
	"github.com/hwwadmin/yomi-boot/component/common/token"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// fakeChangePasswordUser 只实现编排会调用到的改密契约方法
type fakeChangePasswordUser struct {
	service_contract.UserService
	verifyGot    *userinput.ChangePasswordInput
	verifyErr    error
	verifyInTx   bool
	updateGot    *userinput.UpdatePasswordInput
	updateErr    error
	updateCalled int
	updateInTx   bool
}

func (f *fakeChangePasswordUser) VerifyPasswordChange(ctx context.Context, in *userinput.ChangePasswordInput) error {
	f.verifyGot = in
	f.verifyInTx = inTransaction(ctx)
	return f.verifyErr
}

func (f *fakeChangePasswordUser) UpdatePassword(ctx context.Context, in *userinput.UpdatePasswordInput) error {
	f.updateCalled++
	f.updateGot = in
	f.updateInTx = inTransaction(ctx)
	return f.updateErr
}

// txMarkerKey 标记当前 context 已进入事务
type txMarkerKey struct{}

func inTransaction(ctx context.Context) bool {
	marked, _ := ctx.Value(txMarkerKey{}).(bool)
	return marked
}

// trackingTxRunner 在事务标记内执行闭包
type trackingTxRunner struct {
	runs int
}

func (r *trackingTxRunner) Run(ctx context.Context, fn func(ctx context.Context) error) error {
	r.runs++
	return fn(context.WithValue(ctx, txMarkerKey{}, true))
}

func (r *trackingTxRunner) InTx(ctx context.Context) bool { return inTransaction(ctx) }

// fakeRevokeToken 只实现令牌撤销；可配置恒定失败
type fakeRevokeToken struct {
	token.TokenService
	revoked []int64
	err     error
}

func (f *fakeRevokeToken) RevokeByUserID(_ context.Context, userID int64) error {
	if f.err != nil {
		return f.err
	}
	f.revoked = append(f.revoked, userID)
	return nil
}

// fakeReplayChecker 是幂等重放查询测试桩
type fakeReplayChecker struct {
	completed bool
	err       error
	calls     int
	got       frameworkidem.Key
}

func (f *fakeReplayChecker) Completed(_ context.Context, key frameworkidem.Key) (bool, error) {
	f.calls++
	f.got = key
	return f.completed, f.err
}

// fakeAuditRecorder 记录审计调用次数与结果
type fakeAuditRecorder struct {
	starts   int
	finishes int
	outcome  audit.Outcome
}

func (f *fakeAuditRecorder) Start(context.Context, audit.Spec) audit.Ref {
	f.starts++
	return audit.Ref{AuditID: 1}
}

func (f *fakeAuditRecorder) Finish(_ context.Context, _ audit.Ref, _ audit.Spec, outcome audit.Outcome) {
	f.finishes++
	f.outcome = outcome
}

func newChangePasswordUsecase(
	users *fakeChangePasswordUser,
	tokens *fakeRevokeToken,
	runner *trackingTxRunner,
	recorder audit.Recorder,
	limiter redisratelimit.LimitService,
	replay support.IdempotencyReplayChecker,
) *ChangePasswordUsecase {
	return NewChangePasswordUsecase(users, tokens, nil, runner, recorder, limiter, replay)
}

func TestChangePasswordUsesOperatorAndRevokesTokens(t *testing.T) {
	users := &fakeChangePasswordUser{}
	tokens := &fakeRevokeToken{}
	runner := &trackingTxRunner{}
	limiter := &fakeLimiter{}
	uc := newChangePasswordUsecase(users, tokens, runner, nil, limiter, nil)

	err := uc.Execute(context.Background(), &view.ChangePasswordInput{OldPassword: "old", NewPassword: "new"}, 7, "10.0.0.1")
	if err != nil {
		t.Fatalf("修改密码失败: %v", err)
	}
	if users.verifyGot == nil || users.verifyGot.ID != 7 || users.verifyGot.OldPassword != "old" || users.verifyGot.NewPassword != "new" {
		t.Fatalf("原密码校验入参不符: %+v", users.verifyGot)
	}
	if users.verifyInTx {
		t.Fatal("原密码校验必须在事务外执行")
	}
	if users.updateCalled != 1 || users.updateGot == nil || !users.updateInTx {
		t.Fatalf("密码更新应在事务内执行: called=%d got=%+v inTx=%v", users.updateCalled, users.updateGot, users.updateInTx)
	}
	if users.updateGot.ID != 7 || users.updateGot.OperatorID != 7 || users.updateGot.NewPassword != "new" {
		t.Fatalf("密码更新入参不符: %+v", users.updateGot)
	}
	if len(tokens.revoked) != 1 || tokens.revoked[0] != 7 {
		t.Fatalf("改密成功应撤销该用户全部令牌: %v", tokens.revoked)
	}
	if limiter.calls != 2 {
		t.Fatalf("应检查用户与 IP 两个限流维度: calls=%d", limiter.calls)
	}
	if limiter.key != changePasswordIPRateLimitKey("10.0.0.1") {
		t.Fatalf("最后一次限流 key 应为 IP 维度: %s", limiter.key)
	}
}

func TestChangePasswordDomainErrorSkipsRevoke(t *testing.T) {
	users := &fakeChangePasswordUser{verifyErr: errors.Sentinel(service_contract.ErrOldPasswordMismatch)}
	tokens := &fakeRevokeToken{}
	recorder := &fakeAuditRecorder{}
	uc := newChangePasswordUsecase(users, tokens, &trackingTxRunner{}, recorder, &fakeLimiter{}, nil)

	err := uc.Execute(context.Background(), &view.ChangePasswordInput{OldPassword: "old", NewPassword: "new"}, 7, "10.0.0.1")
	if !errors.Is(err, service_contract.ErrOldPasswordMismatch) {
		t.Fatalf("期望 ErrOldPasswordMismatch，实际 %v", err)
	}
	if users.updateCalled != 0 || len(tokens.revoked) != 0 {
		t.Fatalf("校验失败不应更新密码或撤销令牌: update=%d revoked=%v", users.updateCalled, tokens.revoked)
	}
	if recorder.starts != 1 || recorder.finishes != 1 || recorder.outcome.BizCode != service_contract.ErrOldPasswordMismatch.Code {
		t.Fatalf("校验失败应记录失败审计: %+v", recorder)
	}
}

func TestChangePasswordRevokeFailureKeepsMessage(t *testing.T) {
	users := &fakeChangePasswordUser{}
	tokens := &fakeRevokeToken{err: errors.New("redis down")}
	uc := newChangePasswordUsecase(users, tokens, &trackingTxRunner{}, nil, &fakeLimiter{}, nil)

	err := uc.Execute(context.Background(), &view.ChangePasswordInput{OldPassword: "old", NewPassword: "new"}, 7, "10.0.0.1")
	if !errors.Is(err, support.ErrPasswordChangeTokenRevokeFailed) {
		t.Fatalf("期望 ErrPasswordChangeTokenRevokeFailed，实际 %v", err)
	}
}

func TestChangePasswordRejectsMissingOperator(t *testing.T) {
	users := &fakeChangePasswordUser{}
	tokens := &fakeRevokeToken{}
	limiter := &fakeLimiter{}
	uc := newChangePasswordUsecase(users, tokens, &trackingTxRunner{}, nil, limiter, nil)

	if err := uc.Execute(context.Background(), &view.ChangePasswordInput{OldPassword: "old", NewPassword: "new"}, 0, "10.0.0.1"); err == nil {
		t.Fatal("缺少操作者应报错")
	}
	if users.verifyGot != nil || users.updateCalled != 0 || len(tokens.revoked) != 0 || limiter.calls != 0 {
		t.Fatalf("缺少操作者不应触达后续步骤: verify=%v update=%d revoked=%v limiter=%d",
			users.verifyGot, users.updateCalled, tokens.revoked, limiter.calls)
	}
}

func TestChangePasswordRateLimitedSkipsVerify(t *testing.T) {
	users := &fakeChangePasswordUser{}
	tokens := &fakeRevokeToken{}
	limiter := &fakeLimiter{err: errors.Sentinel(redisratelimit.ErrRateLimited)}
	uc := newChangePasswordUsecase(users, tokens, &trackingTxRunner{}, nil, limiter, nil)

	err := uc.Execute(context.Background(), &view.ChangePasswordInput{OldPassword: "old", NewPassword: "new"}, 7, "10.0.0.1")
	if !errors.Is(err, ErrChangePasswordRateLimited) {
		t.Fatalf("期望 ErrChangePasswordRateLimited，实际 %v", err)
	}
	if users.verifyGot != nil || users.updateCalled != 0 || len(tokens.revoked) != 0 {
		t.Fatalf("限流后不应校验原密码或更新: verify=%v update=%d revoked=%v",
			users.verifyGot, users.updateCalled, tokens.revoked)
	}
}

func TestChangePasswordRateLimitUnavailable(t *testing.T) {
	users := &fakeChangePasswordUser{}
	limiter := &fakeLimiter{err: errors.New("redis down")}
	uc := newChangePasswordUsecase(users, &fakeRevokeToken{}, &trackingTxRunner{}, nil, limiter, nil)

	err := uc.Execute(context.Background(), &view.ChangePasswordInput{OldPassword: "old", NewPassword: "new"}, 7, "10.0.0.1")
	if err == nil || errors.Is(err, ErrChangePasswordRateLimited) {
		t.Fatalf("限流存储故障应向上返回普通错误，实际 %v", err)
	}
	if users.verifyGot != nil {
		t.Fatalf("限流故障不应校验原密码: %+v", users.verifyGot)
	}
}

func TestChangePasswordReplaySkipsVerifyFailure(t *testing.T) {
	users := &fakeChangePasswordUser{verifyErr: errors.Sentinel(service_contract.ErrOldPasswordMismatch)}
	tokens := &fakeRevokeToken{}
	replay := &fakeReplayChecker{completed: true}
	recorder := &fakeAuditRecorder{}
	uc := newChangePasswordUsecase(users, tokens, &trackingTxRunner{}, recorder, &fakeLimiter{}, replay)

	err := uc.Execute(context.Background(), &view.ChangePasswordInput{
		OldPassword:    "old",
		NewPassword:    "new",
		IdempotencyKey: "replay-key",
	}, 7, "10.0.0.1")
	if err != nil {
		t.Fatalf("已完成的幂等重放应返回成功: %v", err)
	}
	if replay.calls != 1 || replay.got.BizID != "replay-key" || replay.got.BizSubID != OperationChangePassword {
		t.Fatalf("幂等重放查询入参不符: calls=%d key=%+v", replay.calls, replay.got)
	}
	if users.updateCalled != 0 || len(tokens.revoked) != 0 {
		t.Fatalf("幂等重放不应再次更新或撤销: update=%d revoked=%v", users.updateCalled, tokens.revoked)
	}
	if recorder.starts != 0 || recorder.finishes != 0 {
		t.Fatalf("幂等重放不应重复写审计: %+v", recorder)
	}
}
