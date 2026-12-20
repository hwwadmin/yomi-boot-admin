package view

import (
	"yomi-admin-backend/domains/httprecord/pkg/shared/entity"

	commonhttprecord "github.com/hwwadmin/yomi-boot/component/common/httprecord"
	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// PageRecordsInput 访问记录分页入参
type PageRecordsInput struct {
	dto.PageInput
	Keyword     string `json:"keyword"`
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

// SaveRecordInput 访问记录消费入参：由 httprecord 插件记录映射而来
type SaveRecordInput struct {
	ServiceType    string
	ServiceVersion string
	TraceParent    string
	RequestAt      int64 // 请求到达时间，Unix 毫秒时间戳
	DurationMS     int64

	Method    string
	Path      string
	Route     string
	Query     string
	ClientIP  string
	UserAgent string

	RequestHeaders       map[string]string
	RequestBody          string
	RequestBodyTruncated bool

	UserID     int64
	ClientType string

	StatusCode            int
	ResponseBody          string
	ResponseBodyTruncated bool
	BizCode               string
	BizMsg                string
}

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

// NewSaveRecordInput 将插件访问记录转换为落库用例入参
func NewSaveRecordInput(record *commonhttprecord.HttpRecord) *SaveRecordInput {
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
