package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/support"
	"yomi-admin-backend/apps/server/internal/view"

	rbacinput "yomi-admin-backend/domains/rbac/pkg/shared/input"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	dbtx "github.com/hwwadmin/yomi-boot/component/common/db/tx"
	frameworkidem "github.com/hwwadmin/yomi-boot/component/common/idempotency"
)

// operationCreateRole 是创建角色的幂等操作类型
const operationCreateRole = "CREATE_ROLE"

// CreateRoleUsecase 创建角色编排
type CreateRoleUsecase struct {
	rbac rbaccontract.RbacAdminService
	idem *frameworkidem.Guard
	tx   dbtx.Runner
}

// NewCreateRoleUsecase 创建角色用例
func NewCreateRoleUsecase(rbac rbaccontract.RbacAdminService, idem *frameworkidem.Guard, tx dbtx.Runner) *CreateRoleUsecase {
	return &CreateRoleUsecase{rbac: rbac, idem: idem, tx: tx}
}

// Execute 在幂等保护与事务中创建角色
func (uc *CreateRoleUsecase) Execute(ctx context.Context, in *view.CreateRoleInput) (*view.RoleItem, error) {
	key, err := support.IdempotencyKey(in.IdempotencyKey, operationCreateRole)
	if err != nil {
		return nil, err
	}

	return support.RunIdempotent(uc.idem, uc.tx, ctx, key, func(txCtx context.Context) (*view.RoleItem, error) {
		role, createErr := uc.rbac.CreateRole(txCtx, &rbacinput.CreateRoleInput{
			Code:       in.Code,
			Name:       in.Name,
			Remark:     in.Remark,
			OperatorID: in.OperatorID,
		})
		if createErr != nil {
			return nil, createErr
		}
		item := view.ToRoleItem(role)
		return &item, nil
	})
}
