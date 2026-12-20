package view

import (
	sysparamentity "yomi-admin-backend/domains/sysparam/pkg/shared/entity"
	sysparamenums "yomi-admin-backend/domains/sysparam/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// PageParamsInput 参数分页入参
type PageParamsInput struct {
	dto.PageInput
	Keyword   string                       `json:"keyword"`
	Status    sysparamenums.Status         `json:"status"`
	ValueType sysparamenums.ParamValueType `json:"valueType"`
}

// ParamItem 参数列表项
type ParamItem struct {
	ID         dto.JSONInt64                `json:"id"`
	Key        string                       `json:"key"`
	Value      string                       `json:"value"`
	ValueType  sysparamenums.ParamValueType `json:"valueType"`
	Name       string                       `json:"name"`
	Remark     string                       `json:"remark"`
	Status     sysparamenums.Status         `json:"status"`
	CreateTime int64                        `json:"createTime"`
	UpdateTime int64                        `json:"updateTime"`
}

// CreateParamInput 创建参数入参
type CreateParamInput struct {
	Key        string                       `json:"key"`
	Value      string                       `json:"value"`
	ValueType  sysparamenums.ParamValueType `json:"valueType"`
	Name       string                       `json:"name"`
	Remark     string                       `json:"remark"`
	OperatorID int64                        `json:"-"`

	// IdempotencyKey 来自请求头 X-Idempotency-Key；为空时不做幂等保护
	IdempotencyKey string `json:"-"`
}

// UpdateParamInput 更新参数入参；键与值类型不可变，启停走独立接口
type UpdateParamInput struct {
	ID         dto.JSONInt64 `json:"id"`
	Value      string        `json:"value"`
	Name       string        `json:"name"`
	Remark     string        `json:"remark"`
	OperatorID int64         `json:"-"`
}

// DeleteParamInput 删除参数入参
type DeleteParamInput struct {
	ID         dto.JSONInt64 `json:"id"`
	OperatorID int64         `json:"-"`
}

// SetParamStatusInput 参数启停入参
type SetParamStatusInput struct {
	ID         dto.JSONInt64        `json:"id"`
	Status     sysparamenums.Status `json:"status"`
	OperatorID int64                `json:"-"`
}

// ToParamItem 将参数实体转换为列表项
func ToParamItem(param *sysparamentity.Param) ParamItem {
	return ParamItem{
		ID:         dto.JSONInt64(param.ID),
		Key:        param.Key,
		Value:      param.Value,
		ValueType:  param.ValueType,
		Name:       param.Name,
		Remark:     param.Remark,
		Status:     param.Status,
		CreateTime: param.CreateTime,
		UpdateTime: param.UpdateTime,
	}
}
