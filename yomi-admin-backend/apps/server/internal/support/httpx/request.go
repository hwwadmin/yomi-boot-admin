package httpx

import (
	"net/http"
	"strconv"
	"yomi-admin-backend/apps/server/internal/support"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot/errs"
)

// OperatorID 从令牌会话读取当前操作者 ID
func OperatorID(w http.ResponseWriter, r *http.Request) (int64, bool) {
	id, err := token.OperatorID(r.Context())
	if err != nil {
		WriteError(w, r, err, token.ErrTokenInvalid)
		return 0, false
	}
	return id, true
}

// QueryID 解析查询参数中的雪花 ID
func QueryID(w http.ResponseWriter, r *http.Request, name string) (int64, bool) {
	id, err := strconv.ParseInt(r.URL.Query().Get(name), 10, 64)
	if err != nil || id <= 0 {
		WriteError(w, r, errs.Sentinel(errs.ErrInvalidInput), errs.ErrInvalidInput)
		return 0, false
	}
	return id, true
}

// QueryInt 读取整数查询参数，非法或缺省时使用默认值
func QueryInt(r *http.Request, key string, defaultValue int) int {
	value, err := strconv.Atoi(r.URL.Query().Get(key))
	if err != nil {
		return defaultValue
	}
	return value
}

// QueryInt64 读取 64 位整数查询参数，非法或缺省时使用默认值
func QueryInt64(r *http.Request, key string, defaultValue int64) int64 {
	value, err := strconv.ParseInt(r.URL.Query().Get(key), 10, 64)
	if err != nil {
		return defaultValue
	}
	return value
}

// IdempotencyKey 读取请求头中的幂等键；缺省时返回空串
func IdempotencyKey(r *http.Request) string {
	return r.Header.Get(support.IdempotencyKeyHeader)
}
