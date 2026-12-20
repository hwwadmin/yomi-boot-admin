package sysparam

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	sysparaminput "yomi-admin-backend/domains/sysparam/pkg/shared/input"
	sysparamcontract "yomi-admin-backend/domains/sysparam/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// PageParamsUsecase 参数分页编排
type PageParamsUsecase struct {
	sysparam sysparamcontract.SysParamAdminService
}

// NewPageParamsUsecase 创建参数分页用例
func NewPageParamsUsecase(sysparam sysparamcontract.SysParamAdminService) *PageParamsUsecase {
	return &PageParamsUsecase{sysparam: sysparam}
}

// Execute 分页查询参数
func (uc *PageParamsUsecase) Execute(ctx context.Context, in *view.PageParamsInput) (dto.PageOutput[view.ParamItem], error) {
	in.ValiPage()

	out, err := uc.sysparam.PageParams(ctx, &sysparaminput.PageParamsInput{
		Keyword:   in.Keyword,
		Status:    in.Status,
		ValueType: in.ValueType,
		Page:      in.Page,
		PageSize:  in.PageSize,
	})
	if err != nil {
		return dto.PageOutput[view.ParamItem]{}, err
	}

	items := make([]view.ParamItem, 0, len(out.Items))
	for _, param := range out.Items {
		items = append(items, view.ToParamItem(param))
	}
	return dto.NewPageOutput(items, out.Total), nil
}
