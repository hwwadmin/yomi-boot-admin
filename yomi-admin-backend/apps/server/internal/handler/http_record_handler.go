// Package handler 入口适配层：HTTP 路由与插件消费回调
package handler

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	httprecoreusecase "yomi-admin-backend/apps/server/internal/usecase/httprecord"

	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"

	"github.com/gin-gonic/gin"
)

// HttpRecordHandler HTTP 访问记录路由
type HttpRecordHandler struct {
	pageUC *httprecoreusecase.PageRecordsUsecase
	getUC  *httprecoreusecase.GetRecordUsecase
}

// NewHttpRecordHandler 创建 HTTP 访问记录 Handler
func NewHttpRecordHandler(
	pageUC *httprecoreusecase.PageRecordsUsecase,
	getUC *httprecoreusecase.GetRecordUsecase,
) *HttpRecordHandler {
	return &HttpRecordHandler{pageUC: pageUC, getUC: getUC}
}

// Routes 注册 HTTP 访问记录路由
func (h *HttpRecordHandler) Routes(router *gin.RouterGroup) {
	router.GET("/api/system/http-record", h.page)
	router.GET("/api/system/http-record/detail", h.get)
}

func (h *HttpRecordHandler) page(c *gin.Context) {
	in := &view.PageRecordsInput{
		PageInput:   dto.PageInput{Page: httpx.QueryInt(c, "page", 1), PageSize: httpx.QueryInt(c, "pageSize", 10)},
		Keyword:     c.Query("keyword"),
		Method:      c.Query("method"),
		StatusClass: c.Query("statusClass"),
		UserID:      httpx.QueryInt64(c, "userId", 0),
		StartTime:   httpx.QueryInt64(c, "startTime", 0),
		EndTime:     httpx.QueryInt64(c, "endTime", 0),
	}
	httpx.Handle(c, func(ctx context.Context) (dto.PageOutput[view.RecordItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *HttpRecordHandler) get(c *gin.Context) {
	id, ok := httpx.QueryID(c, "id")
	if !ok {
		return
	}
	httpx.Handle(c, func(ctx context.Context) (*view.RecordDetail, error) {
		return h.getUC.Execute(ctx, id)
	})
}
