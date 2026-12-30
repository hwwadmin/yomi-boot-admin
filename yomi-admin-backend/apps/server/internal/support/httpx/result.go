// Package httpx 入口适配层通用 HTTP 工具：响应收敛、参数解析与操作者提取。
package httpx

import (
	"context"
	"net/http"

	token "github.com/hwwadmin/yomi-boot-infra/token/contract"
	"github.com/hwwadmin/yomi-boot-infra/token/tokenhttp"
	"github.com/hwwadmin/yomi-boot/errs"
	corehandler "github.com/hwwadmin/yomi-boot/web/handler"
)

// wireSentinels 是框架层直接作为 code 使用的通用错误，属于对外契约，不能收敛。
var wireSentinels = []error{
	errs.ErrInvalidBody,
	errs.ErrInvalidInput,
	errs.ErrRequestTimeout,
	errs.ErrRequestBodyTooLarge,
}

// publicSentinels 是允许原样作为对外 code 的普通哨兵错误。
var publicSentinels = []error{
	errs.ErrInvalidBody,
	errs.ErrInvalidInput,
	errs.ErrRequestTimeout,
	errs.ErrRequestBodyTooLarge,
	tokenhttp.ErrTokenRequired,
	token.ErrTokenInvalid,
	tokenhttp.ErrTokenValidateFailed,
}

// statusClientClosedRequest 是客户端取消请求时的记录状态码（nginx 约定）。
const statusClientClosedRequest = 499

// failureFallback 判断错误是否需要兜底为 INTERNAL_ERROR；nil 表示保留原错误。
func failureFallback(err error) error {
	for _, sentinel := range wireSentinels {
		if errs.Is(err, sentinel) {
			return nil
		}
	}
	return errs.ErrInternal
}

// isPublicError 判断错误是否可原样对外返回：BizError，或未被包装改写的哨兵错误。
func isPublicError(err error) bool {
	if err == nil {
		return false
	}
	var biz *errs.BizError
	if errs.As(err, &biz) && biz != nil && biz.Code != "" {
		return true
	}
	for _, sentinel := range publicSentinels {
		if errs.Is(err, sentinel) && err.Error() == sentinel.Error() {
			return true
		}
	}
	return false
}

// IsClientCanceled 判断请求是否已被客户端取消。
func IsClientCanceled(r *http.Request) bool {
	if r == nil {
		return false
	}
	return errs.Is(r.Context().Err(), context.Canceled)
}

// WriteError 输出失败响应；客户端已取消的请求不写响应体，也不记错误日志。
// 未指定 fallback 且错误不适合对外展示时，统一收敛为 INTERNAL_ERROR。
func WriteError(w http.ResponseWriter, r *http.Request, err error, fallback error) {
	if IsClientCanceled(r) {
		w.WriteHeader(statusClientClosedRequest)
		return
	}
	if fallback == nil && !isPublicError(err) {
		fallback = errs.ErrInternal
	}
	corehandler.WriteBusinessErrorWithFallback(w, r, err, fallback)
}

// Handle 执行业务用例并输出响应。
// 用例只应返回 BizError 或内部错误：BizError 与框架通用码保留自己的 code，
// 其余无法识别的错误统一收敛为 INTERNAL_ERROR，避免内部错误文本被当作业务码返回给客户端。
func Handle[T any](w http.ResponseWriter, r *http.Request, fn func(ctx context.Context) (T, error)) {
	output, err := fn(r.Context())
	if err != nil {
		WriteError(w, r, err, failureFallback(err))
		return
	}
	corehandler.WriteSuccess(w, r, output)
}

// HandleVoid 同 Handle，用于无返回数据的用例。
func HandleVoid(w http.ResponseWriter, r *http.Request, fn func(ctx context.Context) error) {
	if err := fn(r.Context()); err != nil {
		WriteError(w, r, err, failureFallback(err))
		return
	}
	corehandler.WriteSuccess(w, r, nil)
}
