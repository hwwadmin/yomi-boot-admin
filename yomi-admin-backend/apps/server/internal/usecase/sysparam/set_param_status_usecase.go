package sysparam

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	sysparaminput "yomi-admin-backend/domains/sysparam/pkg/shared/input"
	sysparamcontract "yomi-admin-backend/domains/sysparam/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// SetParamStatusUsecase 参数启停编排
type SetParamStatusUsecase struct {
	sysparam sysparamcontract.SysParamAdminService
}

// NewSetParamStatusUsecase 创建参数启停用例
func NewSetParamStatusUsecase(sysparam sysparamcontract.SysParamAdminService) *SetParamStatusUsecase {
	return &SetParamStatusUsecase{sysparam: sysparam}
}

// Execute 设置参数启停
func (uc *SetParamStatusUsecase) Execute(ctx context.Context, in *view.SetParamStatusInput) error {
	id := in.ID.Int64()
	if id <= 0 {
		return errors.Sentinel(sysparamcontract.ErrInvalidInput)
	}
	return uc.sysparam.SetParamStatus(ctx, &sysparaminput.SetParamStatusInput{
		ID:         id,
		Status:     in.Status,
		OperatorID: in.OperatorID,
	})
}
