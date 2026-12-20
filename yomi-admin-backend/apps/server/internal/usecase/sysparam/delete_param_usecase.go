package sysparam

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	sysparaminput "yomi-admin-backend/domains/sysparam/pkg/shared/input"
	sysparamcontract "yomi-admin-backend/domains/sysparam/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// DeleteParamUsecase 删除参数编排
type DeleteParamUsecase struct {
	sysparam sysparamcontract.SysParamAdminService
}

// NewDeleteParamUsecase 创建删除参数用例
func NewDeleteParamUsecase(sysparam sysparamcontract.SysParamAdminService) *DeleteParamUsecase {
	return &DeleteParamUsecase{sysparam: sysparam}
}

// Execute 物理删除参数；重复删除按成功处理
func (uc *DeleteParamUsecase) Execute(ctx context.Context, in *view.DeleteParamInput) error {
	id := in.ID.Int64()
	if id <= 0 {
		return errors.Sentinel(sysparamcontract.ErrInvalidInput)
	}
	err := uc.sysparam.DeleteParam(ctx, &sysparaminput.DeleteParamInput{
		ID:         id,
		OperatorID: in.OperatorID,
	})
	// 首次删除已提交后重试（超时重放、双击）不应再报 NOT_FOUND
	if errors.Is(err, sysparamcontract.ErrParamNotFound) {
		return nil
	}
	return err
}
