// Package handler 入口适配层：HTTP 路由
package handler

import (
	"context"
	"net/http"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	authusecase "yomi-admin-backend/apps/server/internal/usecase/auth"

	corehandler "github.com/hwwadmin/yomi-boot/web/handler"
	"github.com/hwwadmin/yomi-boot/web/httputil"
)

// AuthHandler 认证相关路由
type AuthHandler struct {
	deps AuthHandlerDeps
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
	return &AuthHandler{deps: deps}
}

// Routes 注册认证路由
func (h *AuthHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET /api/auth/captcha", h.captcha)
	register("GET /api/auth/config", h.loginConfig)
	register("POST /api/auth/login", h.login)
	register("GET /api/auth/profile", h.profile)
	register("POST /api/auth/profile", h.updateProfile)
	register("POST /api/auth/logout", h.logout)
	register("POST /api/auth/password", h.changePassword)
}

// loginConfig 下发登录页公开配置（验证码开关等），免认证
func (h *AuthHandler) loginConfig(w http.ResponseWriter, r *http.Request) {
	httpx.Handle(w, r, func(ctx context.Context) (*view.LoginConfigOutput, error) {
		return h.deps.LoginConfig.Execute(), nil
	})
}

func (h *AuthHandler) captcha(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	httpx.Handle(w, r, func(ctx context.Context) (*view.CaptchaOutput, error) {
		return h.deps.Captcha.Execute(ctx, httputil.ClientIP(r))
	})
}

func (h *AuthHandler) login(w http.ResponseWriter, r *http.Request) {
	in := new(view.LoginInput)
	if !corehandler.BindJSON(w, r, in) {
		return
	}
	clientIP := httputil.ClientIP(r)
	userAgent := r.Header.Get("User-Agent")
	httpx.Handle(w, r, func(ctx context.Context) (*view.LoginOutput, error) {
		return h.deps.Login.Execute(ctx, in, clientIP, userAgent)
	})
}

func (h *AuthHandler) profile(w http.ResponseWriter, r *http.Request) {
	userID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	httpx.Handle(w, r, func(ctx context.Context) (*view.IdentityView, error) {
		return h.deps.Profile.Execute(ctx, userID)
	})
}

func (h *AuthHandler) updateProfile(w http.ResponseWriter, r *http.Request) {
	in := new(view.UpdateProfileInput)
	userID, ok := httpx.BindJSONWithOperator(w, r, in)
	if !ok {
		return
	}
	httpx.Handle(w, r, func(ctx context.Context) (*view.IdentityView, error) {
		return h.deps.UpdateProfile.Execute(ctx, in, userID)
	})
}

func (h *AuthHandler) logout(w http.ResponseWriter, r *http.Request) {
	httpx.HandleVoid(w, r, h.deps.Logout.Execute)
}

func (h *AuthHandler) changePassword(w http.ResponseWriter, r *http.Request) {
	in := new(view.ChangePasswordInput)
	operatorID, ok := httpx.BindJSONWithOperator(w, r, in)
	if !ok {
		return
	}
	in.IdempotencyKey = httpx.IdempotencyKey(r)
	clientIP := httputil.ClientIP(r)
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.deps.ChangePassword.Execute(ctx, in, operatorID, clientIP)
	})
}
