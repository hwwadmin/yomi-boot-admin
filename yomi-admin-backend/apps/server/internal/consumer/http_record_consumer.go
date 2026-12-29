// Package consumer 入口适配层：插件消费回调
package consumer

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	httprecoreusecase "yomi-admin-backend/apps/server/internal/usecase/httprecord"

	"github.com/hwwadmin/yomi-boot/component/core/accesslog"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
	"github.com/hwwadmin/yomi-boot/component/core/logger"
	"github.com/hwwadmin/yomi-boot/component/core/traceid"
)

// recordSaver 保存一条访问记录；由 usecase/httprecord.SaveRecordUsecase 实现。
type recordSaver interface {
	Execute(ctx context.Context, in *view.SaveRecordInput) error
}

// NewHttpRecordConsumer 构造访问记录消费适配器：把插件记录映射为用例入参并落库。
//
// 记录不合法说明消息本身有问题，直接丢弃避免毒消息反复重投；落库失败按可重试处理。
func NewHttpRecordConsumer(save *httprecoreusecase.SaveRecordUsecase) accesslog.Handler {
	return newHttpRecordConsumer(save)
}

// newHttpRecordConsumer 接受接口，便于单测注入保存结果。
func newHttpRecordConsumer(save recordSaver) accesslog.Handler {
	return func(ctx context.Context, record *accesslog.Record) accesslog.Result {
		if record == nil {
			return accesslog.HandleDrop()
		}

		err := save.Execute(ctx, view.NewSaveRecordInput(record))
		if err != nil {
			if errors.Is(err, httprecoreusecase.ErrInvalidRecord) {
				logger.Warn(ctx, "HTTP 访问记录不合法，已丢弃",
					traceid.Traceparent, record.TraceParent,
					"method", record.Method,
					"path", record.Path,
				)
				return accesslog.HandleDrop()
			}
			logger.Warn(ctx, "HTTP 访问记录落库失败",
				"error", err,
				traceid.Traceparent, record.TraceParent,
				"method", record.Method,
				"path", record.Path,
			)
			return accesslog.HandleRetry()
		}
		return accesslog.HandleOK()
	}
}
