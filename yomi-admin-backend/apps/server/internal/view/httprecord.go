package view

import (
	"yomi-admin-backend/domains/httprecord/pkg/shared/entity"
	domaininput "yomi-admin-backend/domains/httprecord/pkg/shared/input"

	"github.com/hwwadmin/yomi-boot-infra/httprecord/accesslog"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
)

// PageRecordsInput 访问记录分页入参
type PageRecordsInput struct {
	dto.PageInput
	Keyword     string `json:"keyword"`
	TraceParent string `json:"traceParent"`
	Method      string `json:"method"`
	StatusClass string `json:"statusClass"`
	UserID      int64  `json:"userId"`
	StartTime   int64  `json:"startTime"`
	EndTime     int64  `json:"endTime"`
}

// RecordItem 访问记录列表项
type RecordItem struct {
	ID             dto.JSONInt64 `json:"id"`
	ServiceType    string        `json:"serviceType"`
	ServiceVersion string        `json:"serviceVersion"`
	TraceParent    string        `json:"traceParent"`
	RequestAt      int64         `json:"requestAt"`
	DurationMS     int64         `json:"durationMs"`
	Method         string        `json:"method"`
	Path           string        `json:"path"`
	Route          string        `json:"route"`
	ClientIP       string        `json:"clientIp"`
	UserID         dto.JSONInt64 `json:"userId"`
	ClientType     string        `json:"clientType"`
	StatusCode     int           `json:"statusCode"`
	BizCode        string        `json:"bizCode"`
	BizMsg         string        `json:"bizMsg"`
}

// RecordDetail 访问记录详情
type RecordDetail struct {
	RecordItem
	Query                 string `json:"query"`
	UserAgent             string `json:"userAgent"`
	RequestHeaders        string `json:"requestHeaders"`
	RequestBody           string `json:"requestBody"`
	RequestBodyTruncated  bool   `json:"requestBodyTruncated"`
	ResponseBody          string `json:"responseBody"`
	ResponseBodyTruncated bool   `json:"responseBodyTruncated"`
	CreateTime            int64  `json:"createTime"`
}

// SaveRecordInput 消费入参沿用本域公开字段。消息格式只在 NewSaveRecordInput 中转换。
type SaveRecordInput domaininput.SaveRecordInput

// ToRecordItem 将访问记录实体转换为列表项
func ToRecordItem(record *entity.Record) RecordItem {
	return RecordItem{
		ID:             dto.JSONInt64(record.ID),
		ServiceType:    record.ServiceType,
		ServiceVersion: record.ServiceVersion,
		TraceParent:    record.TraceParent,
		RequestAt:      record.RequestAt,
		DurationMS:     record.DurationMS,
		Method:         record.Method,
		Path:           record.Path,
		Route:          record.Route,
		ClientIP:       record.ClientIP,
		UserID:         dto.JSONInt64(record.UserID),
		ClientType:     record.ClientType,
		StatusCode:     record.StatusCode,
		BizCode:        record.BizCode,
		BizMsg:         record.BizMsg,
	}
}

// ToRecordDetail 将访问记录实体转换为详情
func ToRecordDetail(record *entity.Record) *RecordDetail {
	return &RecordDetail{
		RecordItem:            ToRecordItem(record),
		Query:                 record.Query,
		UserAgent:             record.UserAgent,
		RequestHeaders:        record.RequestHeaders,
		RequestBody:           record.RequestBody,
		RequestBodyTruncated:  record.RequestBodyTruncated,
		ResponseBody:          record.ResponseBody,
		ResponseBodyTruncated: record.ResponseBodyTruncated,
		CreateTime:            record.CreateTime,
	}
}

// NewSaveRecordInput 将访问记录转换为落库用例入参
func NewSaveRecordInput(record *accesslog.Record) *SaveRecordInput {
	return &SaveRecordInput{
		ServiceType:           record.ServiceType,
		ServiceVersion:        record.ServiceVersion,
		TraceParent:           record.TraceParent,
		RequestAt:             record.RequestAt.UnixMilli(),
		DurationMS:            record.Duration.Milliseconds(),
		Method:                record.Method,
		Path:                  record.Path,
		Route:                 record.Route,
		Query:                 record.Query,
		ClientIP:              record.ClientIP,
		UserAgent:             record.UserAgent,
		RequestHeaders:        record.RequestHeaders,
		RequestBody:           record.RequestBody,
		RequestBodyTruncated:  record.RequestBodyTruncated,
		UserID:                record.UserID,
		ClientType:            record.ClientType,
		StatusCode:            record.StatusCode,
		ResponseBody:          record.ResponseBody,
		ResponseBodyTruncated: record.ResponseBodyTruncated,
		BizCode:               record.BizCode,
		BizMsg:                record.BizMsg,
	}
}
