// Package auditlog 操作审计日志查询编排
package auditlog

import (
	"context"
	"strings"
	"yomi-admin-backend/apps/server/internal/support/audit"
	"yomi-admin-backend/apps/server/internal/view"

	domaininput "yomi-admin-backend/domains/auditlog/pkg/shared/input"
	domaincontract "yomi-admin-backend/domains/auditlog/service_contract"
	usercontract "yomi-admin-backend/domains/user/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/logger"
	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// PageLogsUsecase 审计日志分页编排
type PageLogsUsecase struct {
	logs  domaincontract.AuditLogReader
	users usercontract.UserService
}

// NewPageLogsUsecase 创建审计日志分页用例；users 用于回填目标用户名
func NewPageLogsUsecase(logs domaincontract.AuditLogReader, users usercontract.UserService) *PageLogsUsecase {
	return &PageLogsUsecase{logs: logs, users: users}
}

// Execute 分页查询审计日志
func (uc *PageLogsUsecase) Execute(ctx context.Context, in *view.PageLogsInput) (dto.PageOutput[view.LogItem], error) {
	in.ValiPage()

	out, err := uc.logs.Page(ctx, &domaininput.PageInput{
		Keyword:   in.Keyword,
		EventCode: strings.TrimSpace(in.EventCode),
		Phase:     in.Phase,
		Result:    in.Result,
		AuditID:   in.AuditID,
		StartTime: in.StartTime,
		EndTime:   in.EndTime,
		Page:      in.Page,
		PageSize:  in.PageSize,
	})
	if err != nil {
		return dto.PageOutput[view.LogItem]{}, err
	}

	items := make([]view.LogItem, 0, len(out.Items))
	for _, log := range out.Items {
		items = append(items, view.ToLogItem(log))
	}
	uc.fillTargetNames(ctx, items)
	return dto.NewPageOutput(items, out.Total), nil
}

// fillTargetNames 按本页出现的目标用户 ID 批量回填用户名；
// 目标用户名不落库，回填失败只告警，列表照常返回（前端会退化成展示目标 ID）
func (uc *PageLogsUsecase) fillTargetNames(ctx context.Context, items []view.LogItem) {
	if uc.users == nil || len(items) == 0 {
		return
	}

	ids := make([]int64, 0, len(items))
	for _, item := range items {
		if item.TargetType == audit.TargetTypeUser && item.TargetID > 0 {
			ids = append(ids, item.TargetID.Int64())
		}
	}
	if len(ids) == 0 {
		return
	}

	names, err := uc.users.GetNamesByIDs(ctx, ids)
	if err != nil {
		logger.Warn(ctx, "回填审计目标用户名失败", "error", err)
		return
	}
	for i := range items {
		if name, ok := names[items[i].TargetID.Int64()]; ok {
			items[i].TargetName = name
		}
	}
}
