// Package handler 入口适配层：HTTP 路由
package handler

import (
	"context"
	"net/http"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	sysparamusecase "yomi-admin-backend/apps/server/internal/usecase/sysparam"

	sysparamenums "yomi-admin-backend/domains/sysparam/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	corehandler "github.com/hwwadmin/yomi-boot/web/handler"
)

// SysParamHandler 系统参数管理路由
type SysParamHandler struct {
	pageUC      *sysparamusecase.PageParamsUsecase
	getUC       *sysparamusecase.GetParamUsecase
	createUC    *sysparamusecase.CreateParamUsecase
	updateUC    *sysparamusecase.UpdateParamUsecase
	deleteUC    *sysparamusecase.DeleteParamUsecase
	setStatusUC *sysparamusecase.SetParamStatusUsecase
}

// SysParamHandlerDeps 系统参数 Handler 依赖
type SysParamHandlerDeps struct {
	Page      *sysparamusecase.PageParamsUsecase
	Get       *sysparamusecase.GetParamUsecase
	Create    *sysparamusecase.CreateParamUsecase
	Update    *sysparamusecase.UpdateParamUsecase
	Delete    *sysparamusecase.DeleteParamUsecase
	SetStatus *sysparamusecase.SetParamStatusUsecase
}

// NewSysParamHandler 创建系统参数 Handler
func NewSysParamHandler(deps SysParamHandlerDeps) *SysParamHandler {
	return &SysParamHandler{
		pageUC:      deps.Page,
		getUC:       deps.Get,
		createUC:    deps.Create,
		updateUC:    deps.Update,
		deleteUC:    deps.Delete,
		setStatusUC: deps.SetStatus,
	}
}

// Routes 注册系统参数管理路由
func (h *SysParamHandler) Routes(register func(string, http.HandlerFunc)) {
	register("GET /api/system/param", h.page)
	register("GET /api/system/param/detail", h.get)
	register("POST /api/system/param/create", h.create)
	register("POST /api/system/param/update", h.update)
	register("POST /api/system/param/delete", h.delete)
	register("POST /api/system/param/set-status", h.setStatus)
}

func (h *SysParamHandler) page(w http.ResponseWriter, r *http.Request) {
	in := &view.PageParamsInput{
		PageInput: dto.PageInput{Page: httpx.QueryInt(r, "page", 1), PageSize: httpx.QueryInt(r, "pageSize", 10)},
		Keyword:   r.URL.Query().Get("keyword"),
		Status:    sysparamenums.NormalizeStatus(r.URL.Query().Get("status")),
		ValueType: sysparamenums.NormalizeParamValueType(r.URL.Query().Get("valueType")),
	}
	httpx.Handle(w, r, func(ctx context.Context) (dto.PageOutput[view.ParamItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *SysParamHandler) get(w http.ResponseWriter, r *http.Request) {
	id, ok := httpx.QueryID(w, r, "id")
	if !ok {
		return
	}
	httpx.Handle(w, r, func(ctx context.Context) (*view.ParamItem, error) {
		return h.getUC.Execute(ctx, id)
	})
}

func (h *SysParamHandler) create(w http.ResponseWriter, r *http.Request) {
	var in view.CreateParamInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	in.IdempotencyKey = httpx.IdempotencyKey(r)
	httpx.Handle(w, r, func(ctx context.Context) (*view.ParamItem, error) {
		return h.createUC.Execute(ctx, &in)
	})
}

func (h *SysParamHandler) update(w http.ResponseWriter, r *http.Request) {
	var in view.UpdateParamInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.updateUC.Execute(ctx, &in)
	})
}

func (h *SysParamHandler) delete(w http.ResponseWriter, r *http.Request) {
	var in view.DeleteParamInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.deleteUC.Execute(ctx, &in)
	})
}

func (h *SysParamHandler) setStatus(w http.ResponseWriter, r *http.Request) {
	var in view.SetParamStatusInput
	if !corehandler.BindJSON(w, r, &in) {
		return
	}
	opID, ok := httpx.OperatorID(w, r)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(w, r, func(ctx context.Context) error {
		return h.setStatusUC.Execute(ctx, &in)
	})
}
