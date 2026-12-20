// Package auth 认证相关编排
package auth

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"strings"
	"time"

	"yomi-admin-backend/apps/server/internal/support"

	"github.com/hwwadmin/yomi-boot/component/common/captcha"
	"github.com/hwwadmin/yomi-boot/component/common/redisratelimit"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// captchaRateLimitPrefix 是验证码生成限流的逻辑 key 前缀
const captchaRateLimitPrefix = "captcha:login:"

// GenerateCaptchaUsecase 生成登录图像验证码编排
type GenerateCaptchaUsecase struct {
	service         captcha.Service
	limiter         redisratelimit.LimitService
	refreshInterval time.Duration
}

// NewGenerateCaptchaUsecase 创建验证码生成用例；refreshInterval<=0 表示不限制生成频率
func NewGenerateCaptchaUsecase(service captcha.Service, limiter redisratelimit.LimitService, refreshInterval time.Duration) *GenerateCaptchaUsecase {
	return &GenerateCaptchaUsecase{service: service, limiter: limiter, refreshInterval: refreshInterval}
}

// CaptchaOutput 验证码出参
type CaptchaOutput struct {
	ID        string `json:"id"`
	Image     string `json:"image"`
	ExpiresIn int    `json:"expiresIn"`
}

// Execute 生成验证码；答案只写 Redis，不返回给前端
func (uc *GenerateCaptchaUsecase) Execute(ctx context.Context, clientIP string) (*CaptchaOutput, error) {
	if err := uc.checkRefreshInterval(ctx, clientIP); err != nil {
		return nil, err
	}

	challenge, err := uc.service.Generate(ctx)
	if err != nil {
		return nil, errors.WrapBiz(err, support.ErrCaptchaGenerateFailed.Code, support.ErrCaptchaGenerateFailed.Message)
	}
	return &CaptchaOutput{ID: challenge.ID, Image: challenge.Image, ExpiresIn: challenge.ExpiresIn}, nil
}

// checkRefreshInterval 按 IP 限制生成频率：窗口内只允许生成一次；未配置间隔时直接放行
func (uc *GenerateCaptchaUsecase) checkRefreshInterval(ctx context.Context, clientIP string) error {
	if uc.refreshInterval <= 0 {
		return nil
	}

	rule := redisratelimit.Rule{Limit: 1, Window: uc.refreshInterval}
	err := uc.limiter.Allow(ctx, captchaRateLimitKey(clientIP), rule)
	if err == nil {
		return nil
	}
	if errors.Is(err, redisratelimit.ErrRateLimited) {
		return errors.Sentinel(errors.NewBizf(
			support.ErrCaptchaTooFrequent.Code,
			"验证码刷新过于频繁，请 %d 秒后重试",
			int(uc.refreshInterval/time.Second),
		))
	}
	return errors.WrapBiz(err, support.ErrCaptchaUnavailable.Code, support.ErrCaptchaUnavailable.Message)
}

// captchaRateLimitKey 用 IP 摘要作为限流 key，避免 IP 中的特殊字符影响 Redis key 校验
func captchaRateLimitKey(clientIP string) string {
	ip := strings.TrimSpace(clientIP)
	if ip == "" {
		ip = "unknown"
	}
	sum := sha256.Sum256([]byte(ip))
	return captchaRateLimitPrefix + hex.EncodeToString(sum[:8])
}
