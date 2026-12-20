package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbacinput "yomi-admin-backend/domains/rbac/pkg/shared/input"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// SetRoleStatusUsecase 角色启停编排
type SetRoleStatusUsecase struct {
	rbac rbaccontract.RbacAdminService
}

// NewSetRoleStatusUsecase 创建角色启停用例
func NewSetRoleStatusUsecase(rbac rbaccontract.RbacAdminService) *SetRoleStatusUsecase {
	return &SetRoleStatusUsecase{rbac: rbac}
}

// Execute 设置角色启停
func (uc *SetRoleStatusUsecase) Execute(ctx context.Context, in *view.SetRoleStatusInput) error {
	id := in.ID.Int64()
	if id <= 0 {
		return errors.Sentinel(rbaccontract.ErrInvalidInput)
	}
	return uc.rbac.SetRoleStatus(ctx, &rbacinput.SetRoleStatusInput{
		ID:         id,
		Status:     in.Status,
		OperatorID: in.OperatorID,
	})
}
