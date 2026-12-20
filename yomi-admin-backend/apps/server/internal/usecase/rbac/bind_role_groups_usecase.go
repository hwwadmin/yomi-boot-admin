package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbacinput "yomi-admin-backend/domains/rbac/pkg/shared/input"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	dbtx "github.com/hwwadmin/yomi-boot/component/common/db/tx"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// BindRoleGroupsUsecase 角色权限组绑定编排
type BindRoleGroupsUsecase struct {
	rbac rbaccontract.RbacAdminService
	tx   dbtx.Executor
}

// NewBindRoleGroupsUsecase 创建角色权限组绑定用例
func NewBindRoleGroupsUsecase(rbac rbaccontract.RbacAdminService, tx dbtx.Executor) *BindRoleGroupsUsecase {
	return &BindRoleGroupsUsecase{rbac: rbac, tx: tx}
}

// Execute 在事务中覆盖角色权限组
func (uc *BindRoleGroupsUsecase) Execute(ctx context.Context, in *view.BindRoleGroupsInput) error {
	roleID := in.RoleID.Int64()
	if roleID <= 0 {
		return errors.Sentinel(rbaccontract.ErrInvalidInput)
	}
	return uc.tx.Run(ctx, func(txCtx context.Context) error {
		return uc.rbac.BindRoleGroups(txCtx, &rbacinput.BindRoleGroupsInput{
			RoleID:     roleID,
			GroupIDs:   in.GroupIDs.Int64Slice(),
			OperatorID: in.OperatorID,
		})
	})
}
