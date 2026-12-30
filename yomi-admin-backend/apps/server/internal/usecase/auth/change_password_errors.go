package auth

import "github.com/hwwadmin/yomi-boot/errs"

// ErrChangePasswordRateLimited 改密请求触发频率限制
var ErrChangePasswordRateLimited = errs.NewBiz("ADMIN_CHANGE_PASSWORD_RATE_LIMITED", "改密操作过于频繁，请稍后重试")
