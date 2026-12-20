package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbacinput "yomi-admin-backend/domains/rbac/pkg/shared/input"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// SetPermissionStatusUsecase 权限启停编排
type SetPermissionStatusUsecase struct {
	rbac rbaccontract.RbacAdminService
}

// NewSetPermissionStatusUsecase 创建权限启停用例
func NewSetPermissionStatusUsecase(rbac rbaccontract.RbacAdminService) *SetPermissionStatusUsecase {
	return &SetPermissionStatusUsecase{rbac: rbac}
}

// Execute 设置权限启停
func (uc *SetPermissionStatusUsecase) Execute(ctx context.Context, in *view.SetPermissionStatusInput) error {
	id := in.ID.Int64()
	if id <= 0 {
		return errors.Sentinel(rbaccontract.ErrInvalidInput)
	}
	return uc.rbac.SetPermissionStatus(ctx, &rbacinput.SetPermissionStatusInput{
		ID:         id,
		Status:     in.Status,
		OperatorID: in.OperatorID,
	})
}
