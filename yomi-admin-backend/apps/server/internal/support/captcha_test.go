package support

import (
	"context"
	"testing"

	"github.com/hwwadmin/yomi-boot/component/common/captcha"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// fakeCaptchaService 是验证码服务测试桩
type fakeCaptchaService struct {
	verifyErr   error
	verifyCalls int
	verifyID    string
	verifyCode  string
}

func (f *fakeCaptchaService) Generate(context.Context) (captcha.Challenge, error) {
	return captcha.Challenge{}, nil
}

func (f *fakeCaptchaService) Verify(_ context.Context, id, code string) error {
	f.verifyCalls++
	f.verifyID = id
	f.verifyCode = code
	return f.verifyErr
}

func TestCaptchaVerifyRequiresCode(t *testing.T) {
	service := &fakeCaptchaService{}
	verifier := NewCaptchaVerifier(service, true)

	err := verifier.Verify(context.Background(), "", "1234")
	if !errors.Is(err, ErrCaptchaRequired) {
		t.Fatalf("期望 ErrCaptchaRequired，实际 %v", err)
	}
	if service.verifyCalls != 0 {
		t.Fatalf("参数缺失不应触达验证码服务: %d", service.verifyCalls)
	}
}

func TestCaptchaVerifyPassesIDAndCode(t *testing.T) {
	service := &fakeCaptchaService{}
	verifier := NewCaptchaVerifier(service, true)

	if err := verifier.Verify(context.Background(), "cid", "1234"); err != nil {
		t.Fatalf("校验验证码失败: %v", err)
	}
	if service.verifyCalls != 1 || service.verifyID != "cid" || service.verifyCode != "1234" {
		t.Fatalf("验证码入参不符: calls=%d id=%q code=%q", service.verifyCalls, service.verifyID, service.verifyCode)
	}
}

func TestCaptchaVerifyMapsServiceErrors(t *testing.T) {
	cases := []struct {
		name string
		err  error
		want error
	}{
		{name: "答案不符", err: errors.Sentinel(captcha.ErrMismatch), want: ErrCaptchaMismatch},
		{name: "已过期", err: errors.Sentinel(captcha.ErrExpired), want: ErrCaptchaInvalid},
		{name: "参数非法", err: errors.Sentinel(captcha.ErrInvalidArgument), want: ErrCaptchaInvalid},
		{name: "存储故障", err: errors.New("redis 不可用"), want: ErrCaptchaUnavailable},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			service := &fakeCaptchaService{verifyErr: tc.err}
			verifier := NewCaptchaVerifier(service, true)

			err := verifier.Verify(context.Background(), "cid", "1234")
			if !errors.Is(err, tc.want) {
				t.Fatalf("期望 %v，实际 %v", tc.want, err)
			}
		})
	}
}

func TestCaptchaVerifyDisabledSkipsService(t *testing.T) {
	service := &fakeCaptchaService{verifyErr: errors.Sentinel(captcha.ErrMismatch)}
	verifier := NewCaptchaVerifier(service, false)

	if err := verifier.Verify(context.Background(), "", ""); err != nil {
		t.Fatalf("未启用时不应校验: %v", err)
	}
	if service.verifyCalls != 0 {
		t.Fatalf("未启用时不应触达验证码服务: %d", service.verifyCalls)
	}
}
