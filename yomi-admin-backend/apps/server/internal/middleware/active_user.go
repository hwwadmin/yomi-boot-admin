package middleware

import (
	"context"
	"time"
	userenums "yomi-admin-backend/domains/user/pkg/shared/enums"
	usercontract "yomi-admin-backend/domains/user/service_contract"

	"github.com/hwwadmin/yomi-boot/component/common/token"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
	corehandler "github.com/hwwadmin/yomi-boot/component/core/handler"
	"github.com/hwwadmin/yomi-boot/component/core/logger"
	sharederr "github.com/hwwadmin/yomi-boot/component/core/shared/error"

	"github.com/gin-gonic/gin"
)

const activeUserRevokeTimeout = time.Second

// ActiveUser 拒绝禁用或已删除用户的已登录请求
func ActiveUser(users usercontract.UserService, tokens token.TokenService) gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx := c.Request.Context()
		userID, err := token.OperatorID(ctx)
		if err != nil {
			c.Next()
			return
		}

		user, err := users.GetByID(ctx, userID)
		if err == nil && user != nil && user.Status == userenums.UserStatusEnabled {
			c.Next()
			return
		}
		if err != nil && !errors.Is(err, usercontract.ErrUserNotFound) {
			corehandler.WriteBusinessErrorWithFallback(c, err, sharederr.ErrInternal)
			c.Abort()
			return
		}

		revokeToken(ctx, tokens)
		corehandler.WriteBusinessError(c, errors.Sentinel(token.ErrTokenInvalid))
		c.Abort()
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
