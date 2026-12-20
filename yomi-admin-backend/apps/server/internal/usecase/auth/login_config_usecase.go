// Package auth 认证相关编排
package auth

import "yomi-admin-backend/apps/server/internal/view"

// LoginConfigUsecase 登录页公开配置编排
type LoginConfigUsecase struct {
	captchaRequired bool
}

// NewLoginConfigUsecase 创建登录页配置用例
func NewLoginConfigUsecase(captchaRequired bool) *LoginConfigUsecase {
	return &LoginConfigUsecase{captchaRequired: captchaRequired}
}

// Execute 返回登录页所需的公开配置
func (uc *LoginConfigUsecase) Execute() *view.LoginConfigOutput {
	return &view.LoginConfigOutput{CaptchaRequired: uc.captchaRequired}
}
