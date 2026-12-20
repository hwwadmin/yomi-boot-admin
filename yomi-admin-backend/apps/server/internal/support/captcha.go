package support

import (
	"context"
	"strings"

	yomicaptcha "github.com/hwwadmin/yomi-boot/component/common/captcha"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// 登录图像验证码业务异常
var (
	// ErrCaptchaRequired 未填写验证码
	ErrCaptchaRequired = errors.NewBiz("ADMIN_CAPTCHA_REQUIRED", "请输入验证码")
	// ErrCaptchaInvalid 验证码不存在、已过期或已被使用
	ErrCaptchaInvalid = errors.NewBiz("ADMIN_CAPTCHA_INVALID", "验证码已失效，请刷新后重试")
	// ErrCaptchaMismatch 验证码答案错误
	ErrCaptchaMismatch = errors.NewBiz("ADMIN_CAPTCHA_MISMATCH", "验证码错误")
	// ErrCaptchaTooFrequent 同一 IP 刷新验证码过于频繁
	ErrCaptchaTooFrequent = errors.NewBiz("ADMIN_CAPTCHA_TOO_FREQUENT", "验证码刷新过于频繁，请稍后重试")
	// ErrCaptchaGenerateFailed 生成验证码失败
	ErrCaptchaGenerateFailed = errors.NewBiz("ADMIN_CAPTCHA_GENERATE_FAILED", "验证码生成失败，请稍后重试")
	// ErrCaptchaUnavailable 验证码存储、限流或校验链路不可用
	ErrCaptchaUnavailable = errors.NewBiz("ADMIN_CAPTCHA_UNAVAILABLE", "验证码服务暂不可用，请稍后重试")
)

// CaptchaVerifier 登录图像验证码校验器
type CaptchaVerifier struct {
	service yomicaptcha.Service
	enforce bool
}

// NewCaptchaVerifier 创建验证码校验器；enforce=false 表示登录跳过校验
func NewCaptchaVerifier(service yomicaptcha.Service, enforce bool) *CaptchaVerifier {
	return &CaptchaVerifier{service: service, enforce: enforce}
}

// Verify 校验并消费验证码；未启用时直接放行
func (v *CaptchaVerifier) Verify(ctx context.Context, id, code string) error {
	if !v.enforce {
		return nil
	}
	if strings.TrimSpace(id) == "" || strings.TrimSpace(code) == "" {
		return errors.Sentinel(ErrCaptchaRequired)
	}
	if err := v.service.Verify(ctx, id, code); err != nil {
		return wrapCaptchaError(err)
	}
	return nil
}

// wrapCaptchaError 把 captcha 库哨兵映射为登录业务异常
func wrapCaptchaError(err error) error {
	switch {
	case errors.Is(err, yomicaptcha.ErrMismatch):
		return errors.Sentinel(ErrCaptchaMismatch)
	case errors.Is(err, yomicaptcha.ErrExpired), errors.Is(err, yomicaptcha.ErrInvalidArgument):
		return errors.Sentinel(ErrCaptchaInvalid)
	default:
		return errors.WrapBiz(err, ErrCaptchaUnavailable.Code, ErrCaptchaUnavailable.Message)
	}
}
