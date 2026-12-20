package httpx

import (
	"strconv"
	"yomi-admin-backend/apps/server/internal/support"

	"github.com/hwwadmin/yomi-boot/component/common/token"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
	corehandler "github.com/hwwadmin/yomi-boot/component/core/handler"
	sharederr "github.com/hwwadmin/yomi-boot/component/core/shared/error"

	"github.com/gin-gonic/gin"
)

// OperatorID 从令牌会话读取当前操作者 ID
func OperatorID(c *gin.Context) (int64, bool) {
	id, err := token.OperatorID(c.Request.Context())
	if err != nil {
		corehandler.WriteBusinessError(c, err)
		return 0, false
	}
	return id, true
}

// QueryID 解析查询参数中的雪花 ID
func QueryID(c *gin.Context, name string) (int64, bool) {
	id, err := strconv.ParseInt(c.Query(name), 10, 64)
	if err != nil || id <= 0 {
		corehandler.WriteBusinessError(c, errors.Sentinel(sharederr.ErrInvalidInput))
		return 0, false
	}
	return id, true
}

// QueryInt 读取整数查询参数，非法或缺省时使用默认值
func QueryInt(c *gin.Context, key string, defaultValue int) int {
	value, err := strconv.Atoi(c.DefaultQuery(key, strconv.Itoa(defaultValue)))
	if err != nil {
		return defaultValue
	}
	return value
}

// QueryInt64 读取 64 位整数查询参数，非法或缺省时使用默认值
func QueryInt64(c *gin.Context, key string, defaultValue int64) int64 {
	value, err := strconv.ParseInt(c.DefaultQuery(key, strconv.FormatInt(defaultValue, 10)), 10, 64)
	if err != nil {
		return defaultValue
	}
	return value
}

// IdempotencyKey 读取请求头中的幂等键；缺省时返回空串
func IdempotencyKey(c *gin.Context) string {
	return c.GetHeader(support.IdempotencyKeyHeader)
}
