// Package httprecord HTTP 访问记录编排
package httprecord

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	domaininput "yomi-admin-backend/domains/httprecord/pkg/shared/input"
	domaincontract "yomi-admin-backend/domains/httprecord/service_contract"

	"github.com/hwwadmin/yomi-boot/errs"
)

// ErrInvalidRecord 表示记录内容本身不合法；消费适配器应丢弃消息而不是重投。
var ErrInvalidRecord = errs.NewNoStack("HTTP_RECORD_INVALID")

// SaveRecordUsecase 访问记录落库编排
type SaveRecordUsecase struct {
	records domaincontract.RecordService
}

// NewSaveRecordUsecase 创建访问记录落库用例
func NewSaveRecordUsecase(records domaincontract.RecordService) *SaveRecordUsecase {
	return &SaveRecordUsecase{records: records}
}

// Execute 保存一条访问记录；记录不合法时返回 ErrInvalidRecord 并保留领域错误链
func (uc *SaveRecordUsecase) Execute(ctx context.Context, in *view.SaveRecordInput) error {
	err := uc.records.Save(ctx, (*domaininput.SaveRecordInput)(in))
	if err != nil && errs.Is(err, domaincontract.ErrInvalidInput) {
		return errs.Join(ErrInvalidRecord, err)
	}
	return err
}
