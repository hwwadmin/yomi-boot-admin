// Package handler 入口适配层：HTTP 路由
package handler

import (
	"context"
	"net/http"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	auditlogusecase "yomi-admin-backend/apps/server/internal/usecase/auditlog"

	auditlogenums "yomi-admin-backend/domains/auditlog/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	"github.com/hwwadmin/yomi-boot/errs"
)

// AuditLogHandler 操作审计日志路由
type AuditLogHandler struct {
	pageUC *auditlogusecase.PageLogsUsecase
}

// AuditLogHandlerDeps 审计日志 Handler 依赖
type AuditLogHandlerDeps struct {
	Page *auditlogusecase.PageLogsUsecase
}

// NewAuditLogHandler 创建审计日志 Handler
func NewAuditLogHandler(deps AuditLogHandlerDeps) *AuditLogHandler {
	return &AuditLogHandler{pageUC: deps.Page}
}

// Routes 注册审计日志路由
func (h *AuditLogHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET /api/system/audit-log", h.page)
}

// page 分页查询审计日志
func (h *AuditLogHandler) page(w http.ResponseWriter, r *http.Request) {
	result, err := auditlogenums.ParseResult(r.URL.Query().Get("result"))
	if err != nil {
		httpx.WriteError(w, r, errs.Sentinel(errs.ErrInvalidInput), errs.ErrInvalidInput)
		return
	}
	phase, err := auditlogenums.ParsePhase(r.URL.Query().Get("phase"))
	if err != nil {
		httpx.WriteError(w, r, errs.Sentinel(errs.ErrInvalidInput), errs.ErrInvalidInput)
		return
	}
	in := &view.PageLogsInput{
		PageInput: dto.PageInput{Page: httpx.QueryInt(r, "page", 1), PageSize: httpx.QueryInt(r, "pageSize", 10)},
		Keyword:   r.URL.Query().Get("keyword"),
		EventCode: r.URL.Query().Get("eventCode"),
		Phase:     phase,
		Result:    result,
		AuditID:   httpx.QueryInt64(r, "auditId", 0),
		StartTime: httpx.QueryInt64(r, "startTime", 0),
		EndTime:   httpx.QueryInt64(r, "endTime", 0),
	}
	httpx.Handle(w, r, func(ctx context.Context) (dto.PageOutput[view.LogItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}
