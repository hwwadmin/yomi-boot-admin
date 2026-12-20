package sysparam

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support"
	"yomi-admin-backend/apps/server/internal/view"

	sysparaminput "yomi-admin-backend/domains/sysparam/pkg/shared/input"
	sysparamcontract "yomi-admin-backend/domains/sysparam/service_contract"

	dbtx "github.com/hwwadmin/yomi-boot/component/common/db/tx"
	frameworkidem "github.com/hwwadmin/yomi-boot/component/common/idempotency"
)

// operationCreateParam 是创建系统参数的幂等操作类型
const operationCreateParam = "CREATE_PARAM"

// CreateParamUsecase 创建参数编排
type CreateParamUsecase struct {
	sysparam sysparamcontract.SysParamAdminService
	idem     *frameworkidem.Guard
	tx       dbtx.Runner
}

// NewCreateParamUsecase 创建参数用例
func NewCreateParamUsecase(sysparam sysparamcontract.SysParamAdminService, idem *frameworkidem.Guard, tx dbtx.Runner) *CreateParamUsecase {
	return &CreateParamUsecase{sysparam: sysparam, idem: idem, tx: tx}
}

// Execute 在幂等保护与事务中创建参数
func (uc *CreateParamUsecase) Execute(ctx context.Context, in *view.CreateParamInput) (*view.ParamItem, error) {
	key, err := support.IdempotencyKey(in.IdempotencyKey, operationCreateParam)
	if err != nil {
		return nil, err
	}

	return support.RunIdempotent(uc.idem, uc.tx, ctx, key, func(txCtx context.Context) (*view.ParamItem, error) {
		param, createErr := uc.sysparam.CreateParam(txCtx, &sysparaminput.CreateParamInput{
			Key:        in.Key,
			Value:      in.Value,
			ValueType:  in.ValueType,
			Name:       in.Name,
			Remark:     in.Remark,
			OperatorID: in.OperatorID,
		})
		if createErr != nil {
			return nil, createErr
		}
		item := view.ToParamItem(param)
		return &item, nil
	})
}
