package auth

import "github.com/hwwadmin/yomi-boot/component/core/errors"

// ErrChangePasswordRateLimited 改密请求触发频率限制
var ErrChangePasswordRateLimited = errors.NewBiz("ADMIN_CHANGE_PASSWORD_RATE_LIMITED", "改密操作过于频繁，请稍后重试")
