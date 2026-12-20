package view

import (
	"yomi-admin-backend/domains/auditlog/pkg/shared/entity"
	"yomi-admin-backend/domains/auditlog/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// PageLogsInput 审计日志分页入参
type PageLogsInput struct {
	dto.PageInput
	Keyword   string       `json:"keyword"`
	EventCode string       `json:"eventCode"`
	Phase     enums.Phase  `json:"phase"`
	Result    enums.Result `json:"result"`
	AuditID   int64        `json:"auditId"`
	StartTime int64        `json:"startTime"`
	EndTime   int64        `json:"endTime"`
}

// LogItem 审计日志列表项
type LogItem struct {
	ID           dto.JSONInt64 `json:"id"`
	AuditID      dto.JSONInt64 `json:"auditId"`
	Phase        enums.Phase   `json:"phase"`
	EventCode    string        `json:"eventCode"`
	OperatorID   dto.JSONInt64 `json:"operatorId"`
	OperatorName string        `json:"operatorName"`
	ClientIP     string        `json:"clientIp"`
	TargetType   string        `json:"targetType"`
	TargetID     dto.JSONInt64 `json:"targetId"`
	TargetName   string        `json:"targetName"`
	Result       enums.Result  `json:"result"`
	BizCode      string        `json:"bizCode"`
	CreateTime   int64         `json:"createTime"`
}

// ToLogItem 将审计日志实体转换为列表项；目标用户名不落库，由查询用例回填
func ToLogItem(log *entity.Log) LogItem {
	if log == nil {
		return LogItem{}
	}
	return LogItem{
		ID:           dto.JSONInt64(log.ID),
		AuditID:      dto.JSONInt64(log.AuditID),
		Phase:        log.Phase,
		EventCode:    log.EventCode,
		OperatorID:   dto.JSONInt64(log.OperatorID),
		OperatorName: log.OperatorName,
		ClientIP:     log.ClientIP,
		TargetType:   log.TargetType,
		TargetID:     dto.JSONInt64(log.TargetID),
		Result:       log.Result,
		BizCode:      log.BizCode,
		CreateTime:   log.CreateTime,
	}
}
