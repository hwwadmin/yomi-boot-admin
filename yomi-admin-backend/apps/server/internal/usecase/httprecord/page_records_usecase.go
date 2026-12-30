// Package httprecord HTTP 访问记录编排
package httprecord

import (
	"context"

	"yomi-admin-backend/apps/server/internal/view"

	domaininput "yomi-admin-backend/domains/httprecord/pkg/shared/input"
	domaincontract "yomi-admin-backend/domains/httprecord/service_contract"

	"github.com/hwwadmin/yomi-boot-infra/types/dto"
)

// PageRecordsUsecase 访问记录分页编排
type PageRecordsUsecase struct {
	records domaincontract.RecordService
}

// NewPageRecordsUsecase 创建访问记录分页用例
func NewPageRecordsUsecase(records domaincontract.RecordService) *PageRecordsUsecase {
	return &PageRecordsUsecase{records: records}
}

// Execute 分页查询访问记录
func (uc *PageRecordsUsecase) Execute(ctx context.Context, in *view.PageRecordsInput) (dto.PageOutput[view.RecordItem], error) {
	in.ValiPage()

	out, err := uc.records.Page(ctx, &domaininput.PageRecordsInput{
		Keyword:     in.Keyword,
		TraceParent: in.TraceParent,
		Method:      in.Method,
		StatusClass: in.StatusClass,
		UserID:      in.UserID,
		StartTime:   in.StartTime,
		EndTime:     in.EndTime,
		Page:        in.Page,
		PageSize:    in.PageSize,
	})
	if err != nil {
		return dto.PageOutput[view.RecordItem]{}, err
	}

	items := make([]view.RecordItem, 0, len(out.Items))
	for _, record := range out.Items {
		items = append(items, view.ToRecordItem(record))
	}
	return dto.NewPageOutput(items, out.Total), nil
}
