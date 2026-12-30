package middleware

import (
	"context"
	"net/http"
	"time"
	"yomi-admin-backend/apps/server/internal/support/httpx"

	userenums "yomi-admin-backend/domains/user/pkg/shared/enums"
	usercontract "yomi-admin-backend/domains/user/service_contract"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot/errs"
	"github.com/hwwadmin/yomi-boot/logger"
)

const activeUserRevokeTimeout = time.Second

// ActiveUser 拒绝禁用或已删除用户的已登录请求
func ActiveUser(users usercontract.UserService, tokens token.TokenService) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			ctx := r.Context()
			userID, err := token.OperatorID(ctx)
			if err != nil {
				next.ServeHTTP(w, r)
				return
			}

			user, err := users.GetByID(ctx, userID)
			if err == nil && user != nil && user.Status == userenums.UserStatusEnabled {
				next.ServeHTTP(w, r)
				return
			}
			if err != nil && !errs.Is(err, usercontract.ErrUserNotFound) {
				httpx.WriteError(w, r, err, errs.ErrInternal)
				return
			}

			revokeToken(ctx, tokens)
			httpx.WriteError(w, r, errs.Sentinel(token.ErrTokenInvalid), token.ErrTokenInvalid)
		})
	}
}

func revokeToken(ctx context.Context, tokens token.TokenService) {
	if tokens == nil {
		return
	}
	tokenValue, ok := token.TokenValueFromContext(ctx)
	if !ok {
		return
	}
	revokeCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), activeUserRevokeTimeout)
	defer cancel()
	if err := tokens.Revoke(revokeCtx, tokenValue); err != nil {
		logger.Warn(ctx, "撤销无效用户令牌失败", "error", err)
	}
}
