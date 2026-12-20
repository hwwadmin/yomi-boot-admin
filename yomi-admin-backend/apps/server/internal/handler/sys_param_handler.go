// Package handler 入口适配层：HTTP 路由与插件消费回调
package handler

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support/httpx"
	"yomi-admin-backend/apps/server/internal/view"

	sysparamusecase "yomi-admin-backend/apps/server/internal/usecase/sysparam"

	sysparamenums "yomi-admin-backend/domains/sysparam/pkg/shared/enums"

	corehandler "github.com/hwwadmin/yomi-boot/component/core/handler"
	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"

	"github.com/gin-gonic/gin"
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
func (h *SysParamHandler) Routes(router *gin.RouterGroup) {
	router.GET("/api/system/param", h.page)
	router.GET("/api/system/param/detail", h.get)
	router.POST("/api/system/param/create", h.create)
	router.POST("/api/system/param/update", h.update)
	router.POST("/api/system/param/delete", h.delete)
	router.POST("/api/system/param/set-status", h.setStatus)
}

func (h *SysParamHandler) page(c *gin.Context) {
	in := &view.PageParamsInput{
		PageInput: dto.PageInput{Page: httpx.QueryInt(c, "page", 1), PageSize: httpx.QueryInt(c, "pageSize", 10)},
		Keyword:   c.Query("keyword"),
		Status:    sysparamenums.NormalizeStatus(c.Query("status")),
		ValueType: sysparamenums.NormalizeParamValueType(c.Query("valueType")),
	}
	httpx.Handle(c, func(ctx context.Context) (dto.PageOutput[view.ParamItem], error) {
		return h.pageUC.Execute(ctx, in)
	})
}

func (h *SysParamHandler) get(c *gin.Context) {
	id, ok := httpx.QueryID(c, "id")
	if !ok {
		return
	}
	httpx.Handle(c, func(ctx context.Context) (*view.ParamItem, error) {
		return h.getUC.Execute(ctx, id)
	})
}

func (h *SysParamHandler) create(c *gin.Context) {
	var in view.CreateParamInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	in.IdempotencyKey = httpx.IdempotencyKey(c)
	httpx.Handle(c, func(ctx context.Context) (*view.ParamItem, error) {
		return h.createUC.Execute(ctx, &in)
	})
}

func (h *SysParamHandler) update(c *gin.Context) {
	var in view.UpdateParamInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(c, func(ctx context.Context) error {
		return h.updateUC.Execute(ctx, &in)
	})
}

func (h *SysParamHandler) delete(c *gin.Context) {
	var in view.DeleteParamInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(c, func(ctx context.Context) error {
		return h.deleteUC.Execute(ctx, &in)
	})
}

func (h *SysParamHandler) setStatus(c *gin.Context) {
	var in view.SetParamStatusInput
	if !corehandler.BindJSON(c, &in) {
		return
	}
	opID, ok := httpx.OperatorID(c)
	if !ok {
		return
	}
	in.OperatorID = opID
	httpx.HandleVoid(c, func(ctx context.Context) error {
		return h.setStatusUC.Execute(ctx, &in)
	})
}
