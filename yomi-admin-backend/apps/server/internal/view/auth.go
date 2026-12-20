// Package view HTTP 接口视图：入参、出参与对象转换。
package view

import (
	rbacentity "yomi-admin-backend/domains/rbac/pkg/shared/entity"
	"yomi-admin-backend/domains/rbac/pkg/shared/enums"
	userentity "yomi-admin-backend/domains/user/pkg/shared/entity"

	"github.com/hwwadmin/yomi-boot/component/common/captcha"
	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// LoginInput 登录入参
type LoginInput struct {
	Username    string `json:"username"`
	Password    string `json:"password"`
	CaptchaID   string `json:"captchaId"`
	CaptchaCode string `json:"captchaCode"`
}

// LoginOutput 登录出参
type LoginOutput struct {
	Token string        `json:"token"`
	User  *IdentityView `json:"user"`
}

// CaptchaOutput 验证码出参
type CaptchaOutput struct {
	ID        string `json:"id"`
	Image     string `json:"image"`
	ExpiresIn int    `json:"expiresIn"`
}

// LoginConfigOutput 登录页公开配置
type LoginConfigOutput struct {
	CaptchaRequired bool `json:"captchaRequired"` // CaptchaRequired 表示登录是否需要图形验证码
}

// UpdateProfileInput 更新自身资料入参
type UpdateProfileInput struct {
	Nickname string `json:"nickname"`
	Email    string `json:"email"`
	Phone    string `json:"phone"`
}

// ChangePasswordInput 修改自身密码入参
type ChangePasswordInput struct {
	OldPassword string `json:"oldPassword"`
	NewPassword string `json:"newPassword"`

	// IdempotencyKey 来自请求头 X-Idempotency-Key；为空时不做幂等保护
	IdempotencyKey string `json:"-"`
}

// MenuView 登录态返回的菜单视图
type MenuView struct {
	Code   string `json:"code"`
	Name   string `json:"name"`
	UIPath string `json:"uiPath"`
}

// RoleView 登录态返回的角色摘要
type RoleView struct {
	Code   string       `json:"code"`
	Name   string       `json:"name"`
	Status enums.Status `json:"status"`
}

// IdentityView 登录与当前用户接口共用的身份视图
type IdentityView struct {
	ID          dto.JSONInt64 `json:"id"`
	Username    string        `json:"username"`
	Nickname    string        `json:"nickname"`
	Email       string        `json:"email"`
	Phone       string        `json:"phone"`
	Roles       []RoleView    `json:"roles"`
	Permissions []string      `json:"permissions"`
	Menus       []MenuView    `json:"menus"`
}

// ToCaptchaOutput 将验证码挑战转换为出参
func ToCaptchaOutput(challenge captcha.Challenge) *CaptchaOutput {
	return &CaptchaOutput{ID: challenge.ID, Image: challenge.Image, ExpiresIn: challenge.ExpiresIn}
}

// NewIdentityView 将用户资料、角色、权限编码与菜单转换为身份视图
func NewIdentityView(
	user *userentity.User,
	roles []*rbacentity.Role,
	permissions []string,
	menus []*rbacentity.Permission,
) *IdentityView {
	if permissions == nil {
		permissions = []string{}
	}

	roleViews := make([]RoleView, 0, len(roles))
	for _, role := range roles {
		roleViews = append(roleViews, RoleView{
			Code:   role.Code,
			Name:   role.Name,
			Status: role.Status,
		})
	}

	menuViews := make([]MenuView, 0, len(menus))
	for _, menu := range menus {
		menuViews = append(menuViews, MenuView{
			Code:   menu.Code,
			Name:   menu.Name,
			UIPath: menu.UIPath,
		})
	}

	return &IdentityView{
		ID:          dto.JSONInt64(user.ID),
		Username:    user.Username,
		Nickname:    user.Nickname,
		Email:       user.Email,
		Phone:       user.Phone,
		Roles:       roleViews,
		Permissions: permissions,
		Menus:       menuViews,
	}
}
