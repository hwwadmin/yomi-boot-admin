// Package httpx 入口适配层通用 HTTP 工具：响应收敛、参数解析与操作者提取。
package httpx

import (
	"context"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
	corehandler "github.com/hwwadmin/yomi-boot/component/core/handler"
	sharederr "github.com/hwwadmin/yomi-boot/component/core/shared/error"

	"github.com/gin-gonic/gin"
)

// wireSentinels 是框架层直接作为 code 使用的通用错误，属于对外契约，不能收敛。
var wireSentinels = []error{
	sharederr.ErrInvalidBody,
	sharederr.ErrInvalidInput,
	sharederr.ErrRequestTimeout,
	sharederr.ErrRequestBodyTooLarge,
}

// statusClientClosedRequest 是客户端取消请求时的记录状态码（nginx 约定）。
const statusClientClosedRequest = 499

// failureFallback 判断错误是否需要兜底为 INTERNAL_ERROR；nil 表示保留原错误。
func failureFallback(err error) error {
	for _, sentinel := range wireSentinels {
		if errors.Is(err, sentinel) {
			return nil
		}
	}
	return sharederr.ErrInternal
}

// IsClientCanceled 判断请求是否已被客户端取消。
func IsClientCanceled(c *gin.Context) bool {
	if c == nil || c.Request == nil {
		return false
	}
	return errors.Is(c.Request.Context().Err(), context.Canceled)
}

// WriteError 输出失败响应；客户端已取消的请求不写响应体，也不记错误日志。
func WriteError(c *gin.Context, err error, fallback error) {
	if IsClientCanceled(c) {
		c.AbortWithStatus(statusClientClosedRequest)
		return
	}
	corehandler.WriteBusinessErrorWithFallback(c, err, fallback)
}

// Handle 执行业务用例并输出响应。
// 用例只应返回 BizError 或内部错误：BizError 与框架通用码保留自己的 code，
// 其余无法识别的错误统一收敛为 INTERNAL_ERROR，避免内部错误文本被当作业务码返回给客户端。
func Handle[T any](c *gin.Context, fn func(ctx context.Context) (T, error)) {
	output, err := fn(c.Request.Context())
	if err != nil {
		WriteError(c, err, failureFallback(err))
		return
	}
	corehandler.WriteSuccess(c, output)
}

// HandleVoid 同 Handle，用于无返回数据的用例。
func HandleVoid(c *gin.Context, fn func(ctx context.Context) error) {
	if err := fn(c.Request.Context()); err != nil {
		WriteError(c, err, failureFallback(err))
		return
	}
	corehandler.WriteSuccess(c, nil)
}
