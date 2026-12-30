package httpx

import (
	"net/http"
	"net/url"
	"strconv"
	"yomi-admin-backend/apps/server/internal/support"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	"github.com/hwwadmin/yomi-boot/errs"
	corehandler "github.com/hwwadmin/yomi-boot/web/handler"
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

// BindJSONWithOperator 先校验请求体，再从令牌读取操作者。失败时已写回响应。
func BindJSONWithOperator(w http.ResponseWriter, r *http.Request, input any) (int64, bool) {
	if !corehandler.BindJSON(w, r, input) {
		return 0, false
	}
	return OperatorID(w, r)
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

// QueryPage 只解析分页参数。范围校验仍由用例的 ValiPage 负责。
func QueryPage(query url.Values) dto.PageInput {
	return dto.PageInput{
		Page:     queryInt(query, "page", dto.DefaultPage),
		PageSize: queryInt(query, "pageSize", dto.DefaultPageSize),
	}
}

func queryInt(query url.Values, key string, fallback int) int {
	value, err := strconv.Atoi(query.Get(key))
	if err != nil {
		return fallback
	}
	return value
}

// QueryInt64 用于可选筛选条件，缺失或非法时返回零。必填 ID 使用 QueryID。
func QueryInt64(query url.Values, key string) int64 {
	value, err := strconv.ParseInt(query.Get(key), 10, 64)
	if err != nil {
		return 0
	}
	return value
}

// IdempotencyKey 读取请求头中的幂等键；缺省时返回空串
func IdempotencyKey(r *http.Request) string {
	return r.Header.Get(support.IdempotencyKeyHeader)
}
