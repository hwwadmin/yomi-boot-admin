package auth

import (
	"context"
	"testing"
	"time"

	"yomi-admin-backend/apps/server/internal/support"

	"github.com/hwwadmin/yomi-boot/component/common/captcha"
	"github.com/hwwadmin/yomi-boot/component/common/redisratelimit"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// fakeCaptchaService 是验证码服务测试桩
type fakeCaptchaService struct {
	challenge     captcha.Challenge
	generateErr   error
	generateCalls int
}

func (f *fakeCaptchaService) Generate(context.Context) (captcha.Challenge, error) {
	f.generateCalls++
	return f.challenge, f.generateErr
}

func (f *fakeCaptchaService) Verify(context.Context, string, string) error {
	return nil
}

// fakeLimiter 是限流服务测试桩
type fakeLimiter struct {
	err   error
	key   string
	rule  redisratelimit.Rule
	calls int
}

func (f *fakeLimiter) Allow(_ context.Context, key string, rule redisratelimit.Rule) error {
	f.calls++
	f.key = key
	f.rule = rule
	return f.err
}

func (f *fakeLimiter) AllowN(context.Context, string, int64, redisratelimit.Rule) error {
	return errors.New("AllowN 不应被调用")
}

func TestCaptchaGenerateReturnsChallenge(t *testing.T) {
	service := &fakeCaptchaService{challenge: captcha.Challenge{
		ID:        "cid",
		Image:     "data:image/png;base64,xx",
		ExpiresIn: 180,
	}}
	limiter := &fakeLimiter{}
	uc := NewGenerateCaptchaUsecase(service, limiter, 10*time.Second)

	out, err := uc.Execute(context.Background(), "192.168.1.10")
	if err != nil {
		t.Fatalf("生成验证码失败: %v", err)
	}
	if out.ID != "cid" || out.Image != "data:image/png;base64,xx" || out.ExpiresIn != 180 {
		t.Fatalf("验证码出参不符: %+v", out)
	}
	if limiter.calls != 1 {
		t.Fatalf("应按 IP 限流一次: %d", limiter.calls)
	}
	if limiter.rule != (redisratelimit.Rule{Limit: 1, Window: 10 * time.Second}) {
		t.Fatalf("限流规则不符: %+v", limiter.rule)
	}
	if limiter.key != captchaRateLimitKey("192.168.1.10") {
		t.Fatalf("限流 key 不符: %s", limiter.key)
	}
}

func TestCaptchaGenerateThrottled(t *testing.T) {
	service := &fakeCaptchaService{}
	limiter := &fakeLimiter{err: errors.Sentinel(redisratelimit.ErrRateLimited)}
	uc := NewGenerateCaptchaUsecase(service, limiter, 10*time.Second)

	_, err := uc.Execute(context.Background(), "192.168.1.10")
	if !errors.Is(err, support.ErrCaptchaTooFrequent) {
		t.Fatalf("期望 ErrCaptchaTooFrequent，实际 %v", err)
	}
	if service.generateCalls != 0 {
		t.Fatalf("限流后不应生成验证码: %d", service.generateCalls)
	}
}

func TestCaptchaGenerateLimiterFailure(t *testing.T) {
	service := &fakeCaptchaService{}
	limiter := &fakeLimiter{err: errors.New("redis 不可用")}
	uc := NewGenerateCaptchaUsecase(service, limiter, 10*time.Second)

	_, err := uc.Execute(context.Background(), "192.168.1.10")
	if !errors.Is(err, support.ErrCaptchaUnavailable) {
		t.Fatalf("期望 ErrCaptchaUnavailable，实际 %v", err)
	}
	if service.generateCalls != 0 {
		t.Fatalf("限流故障时不应生成验证码: %d", service.generateCalls)
	}
}

func TestCaptchaGenerateWithoutRefreshInterval(t *testing.T) {
	service := &fakeCaptchaService{challenge: captcha.Challenge{ID: "cid"}}
	limiter := &fakeLimiter{err: errors.Sentinel(redisratelimit.ErrRateLimited)}
	uc := NewGenerateCaptchaUsecase(service, limiter, 0)

	if _, err := uc.Execute(context.Background(), "192.168.1.10"); err != nil {
		t.Fatalf("未配置间隔时不应限流: %v", err)
	}
	if limiter.calls != 0 {
		t.Fatalf("未配置间隔时不应触达限流: %d", limiter.calls)
	}
}

func TestCaptchaRateLimitKeyIsolatesIP(t *testing.T) {
	if captchaRateLimitKey("10.0.0.1") == captchaRateLimitKey("10.0.0.2") {
		t.Fatal("不同 IP 应使用不同限流 key")
	}
	if captchaRateLimitKey("10.0.0.1") != captchaRateLimitKey(" 10.0.0.1 ") {
		t.Fatal("同一 IP 的限流 key 应稳定")
	}
}

func TestCaptchaGenerateFailure(t *testing.T) {
	service := &fakeCaptchaService{generateErr: errors.Wrap(captcha.ErrGenerateFailed, "渲染失败")}
	uc := NewGenerateCaptchaUsecase(service, &fakeLimiter{}, 10*time.Second)

	_, err := uc.Execute(context.Background(), "192.168.1.10")
	if !errors.Is(err, support.ErrCaptchaGenerateFailed) {
		t.Fatalf("期望 ErrCaptchaGenerateFailed，实际 %v", err)
	}
}
