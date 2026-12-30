// Package handler 入口适配层：HTTP 路由
package handler

import (
	"context"
	"net/http"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	httprecoreusecase "yomi-admin-backend/apps/server/internal/usecase/httprecord"

	"github.com/hwwadmin/yomi-boot-infra/types/dto"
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
func (h *HttpRecordHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET /api/system/http-record", h.page)
	register("GET /api/system/http-record/detail", h.get)
}

func (h *HttpRecordHandler) page(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	in := &view.PageRecordsInput{
		PageInput:   httpx.QueryPage(query),
		Keyword:     query.Get("keyword"),
		TraceParent: query.Get("traceParent"),
		Method:      query.Get("method"),
		StatusClass: query.Get("statusClass"),
		UserID:      httpx.QueryInt64(query, "userId"),
		StartTime:   httpx.QueryInt64(query, "startTime"),
		EndTime:     httpx.QueryInt64(query, "endTime"),
	}
	httpx.Handle(w, r, func(ctx context.Context) (dto.PageOutput[view.RecordItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *HttpRecordHandler) get(w http.ResponseWriter, r *http.Request) {
	id, ok := httpx.QueryID(w, r, "id")
	if !ok {
		return
	}
	httpx.Handle(w, r, func(ctx context.Context) (*view.RecordDetail, error) {
		return h.getUC.Execute(ctx, id)
	})
}
