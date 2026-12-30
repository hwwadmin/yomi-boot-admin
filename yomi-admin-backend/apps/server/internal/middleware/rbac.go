// Package middleware 编排层 HTTP 中间件
package middleware

import (
	"net/http"
	"strings"
	"yomi-admin-backend/apps/server/internal/support/httpx"

	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot/errs"
	"github.com/hwwadmin/yomi-boot/web/httputil"
)

// RBAC 按接口路径模板校验接口权限；skip 中的"方法 + 路径"与 OPTIONS 请求直接放行。
//
// skip 由 biz.auth.public_paths 生成，键格式为 "GET /api/auth/login"，
// 方法与路径都匹配才跳过，避免同名路径的其它方法被顺带放行。
func RBAC(auth rbaccontract.RbacAuthService, skip map[string]struct{}) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if _, ok := skip[skipKey(r.Method, r.URL.Path)]; ok {
				next.ServeHTTP(w, r)
				return
			}
			if r.Method == http.MethodOptions {
				next.ServeHTTP(w, r)
				return
			}

			path := httputil.Route(r)
			if path == "" {
				// 未匹配到路由（404/405）：默认拒绝，避免将来挂上兜底处理器时绕过鉴权
				httpx.WriteError(w, r, errs.Sentinel(rbaccontract.ErrPermissionDenied), rbaccontract.ErrPermissionDenied)
				return
			}

			userID, err := token.OperatorID(r.Context())
			if err != nil {
				httpx.WriteError(w, r, err, token.ErrTokenInvalid)
				return
			}

			allowed, err := auth.CanAccessAPI(r.Context(), userID, strings.ToUpper(r.Method), path)
			if err != nil {
				httpx.WriteError(w, r, err, errs.ErrInternal)
				return
			}
			if !allowed {
				httpx.WriteError(w, r, errs.Sentinel(rbaccontract.ErrPermissionDenied), rbaccontract.ErrPermissionDenied)
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}

// skipKey 组装跳过清单的键：方法统一大写，路径按请求原始路径
func skipKey(method, path string) string {
	return strings.ToUpper(method) + " " + path
}
