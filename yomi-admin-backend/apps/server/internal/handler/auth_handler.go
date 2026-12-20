// Package handler 入口适配层：HTTP 路由与插件消费回调
package handler

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	authusecase "yomi-admin-backend/apps/server/internal/usecase/auth"

	corehandler "github.com/hwwadmin/yomi-boot/component/core/handler"
	"github.com/hwwadmin/yomi-boot/component/core/utils/ginutil"

	"github.com/gin-gonic/gin"
)

// AuthHandler 认证相关路由
type AuthHandler struct {
	loginUC         *authusecase.LoginUsecase
	captchaUC       *authusecase.GenerateCaptchaUsecase
	profileUC       *authusecase.ProfileUsecase
	updateProfileUC *authusecase.UpdateProfileUsecase
	logoutUC        *authusecase.LogoutUsecase
	passwordUC      *authusecase.ChangePasswordUsecase
	configUC        *authusecase.LoginConfigUsecase
}

// AuthHandlerDeps 认证 Handler 依赖
type AuthHandlerDeps struct {
	Login          *authusecase.LoginUsecase
	Captcha        *authusecase.GenerateCaptchaUsecase
	Profile        *authusecase.ProfileUsecase
	UpdateProfile  *authusecase.UpdateProfileUsecase
	Logout         *authusecase.LogoutUsecase
	ChangePassword *authusecase.ChangePasswordUsecase
	LoginConfig    *authusecase.LoginConfigUsecase
}

// NewAuthHandler 创建认证 Handler
func NewAuthHandler(deps AuthHandlerDeps) *AuthHandler {
	return &AuthHandler{
		loginUC:         deps.Login,
		captchaUC:       deps.Captcha,
		profileUC:       deps.Profile,
		updateProfileUC: deps.UpdateProfile,
		logoutUC:        deps.Logout,
		passwordUC:      deps.ChangePassword,
		configUC:        deps.LoginConfig,
	}
}

// Routes 注册认证路由
func (h *AuthHandler) Routes(router *gin.RouterGroup) {
	router.GET("/api/auth/captcha", h.captcha)
	router.GET("/api/auth/config", h.loginConfig)
	router.POST("/api/auth/login", h.login)
	router.GET("/api/auth/profile", h.profile)
	router.POST("/api/auth/profile", h.updateProfile)
	router.POST("/api/auth/logout", h.logout)
	router.POST("/api/auth/password", h.changePassword)
}

// loginConfig 下发登录页公开配置（验证码开关等），免认证
func (h *AuthHandler) loginConfig(c *gin.Context) {
	httpx.Handle(c, func(ctx context.Context) (*view.LoginConfigOutput, error) {
		return h.configUC.Execute(), nil
	})
}

func (h *AuthHandler) captcha(c *gin.Context) {
	c.Header("Cache-Control", "no-store")
	httpx.Handle(c, func(ctx context.Context) (*view.CaptchaOutput, error) {
		return h.captchaUC.Execute(ctx, ginutil.ClientIP(c))
	})
}

func (h *AuthHandler) login(c *gin.Context) {
	in := new(view.LoginInput)
	if !corehandler.BindJSON(c, in) {
		return
	}
	clientIP := ginutil.ClientIP(c)
	userAgent := c.GetHeader("User-Agent")
	httpx.Handle(c, func(ctx context.Context) (*view.LoginOutput, error) {
		return h.loginUC.Execute(ctx, in, clientIP, userAgent)
	})
}

func (h *AuthHandler) profile(c *gin.Context) {
	userID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	httpx.Handle(c, func(ctx context.Context) (*view.IdentityView, error) {
		return h.profileUC.Execute(ctx, userID)
	})
}

func (h *AuthHandler) updateProfile(c *gin.Context) {
	in := new(view.UpdateProfileInput)
	if !corehandler.BindJSON(c, in) {
		return
	}
	userID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	httpx.Handle(c, func(ctx context.Context) (*view.IdentityView, error) {
		return h.updateProfileUC.Execute(ctx, in, userID)
	})
}

func (h *AuthHandler) logout(c *gin.Context) {
	httpx.HandleVoid(c, h.logoutUC.Execute)
}

func (h *AuthHandler) changePassword(c *gin.Context) {
	in := new(view.ChangePasswordInput)
	if !corehandler.BindJSON(c, in) {
		return
	}
	operatorID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.IdempotencyKey = httpx.IdempotencyKey(c)
	clientIP := ginutil.ClientIP(c)
	httpx.HandleVoid(c, func(ctx context.Context) error {
		return h.passwordUC.Execute(ctx, in, operatorID, clientIP)
	})
}
