package sysparam

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	sysparaminput "yomi-admin-backend/domains/sysparam/pkg/shared/input"
	sysparamcontract "yomi-admin-backend/domains/sysparam/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// UpdateParamUsecase 更新参数编排
type UpdateParamUsecase struct {
	sysparam sysparamcontract.SysParamAdminService
}

// NewUpdateParamUsecase 创建更新参数用例
func NewUpdateParamUsecase(sysparam sysparamcontract.SysParamAdminService) *UpdateParamUsecase {
	return &UpdateParamUsecase{sysparam: sysparam}
}

// Execute 更新参数
func (uc *UpdateParamUsecase) Execute(ctx context.Context, in *view.UpdateParamInput) error {
	id := in.ID.Int64()
	if id <= 0 {
		return errors.Sentinel(sysparamcontract.ErrInvalidInput)
	}
	return uc.sysparam.UpdateParam(ctx, &sysparaminput.UpdateParamInput{
		ID:         id,
		Value:      in.Value,
		Name:       in.Name,
		Remark:     in.Remark,
		OperatorID: in.OperatorID,
	})
}
