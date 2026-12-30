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
	in := &view.PageRecordsInput{
		PageInput:   dto.PageInput{Page: httpx.QueryInt(r, "page", 1), PageSize: httpx.QueryInt(r, "pageSize", 10)},
		Keyword:     r.URL.Query().Get("keyword"),
		TraceParent: r.URL.Query().Get("traceParent"),
		Method:      r.URL.Query().Get("method"),
		StatusClass: r.URL.Query().Get("statusClass"),
		UserID:      httpx.QueryInt64(r, "userId", 0),
		StartTime:   httpx.QueryInt64(r, "startTime", 0),
		EndTime:     httpx.QueryInt64(r, "endTime", 0),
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
