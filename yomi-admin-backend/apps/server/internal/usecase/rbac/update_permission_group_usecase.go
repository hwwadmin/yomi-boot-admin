package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbacinput "yomi-admin-backend/domains/rbac/pkg/shared/input"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// UpdatePermissionGroupUsecase 更新权限组编排
type UpdatePermissionGroupUsecase struct {
	rbac rbaccontract.RbacAdminService
}

// NewUpdatePermissionGroupUsecase 创建更新权限组用例
func NewUpdatePermissionGroupUsecase(rbac rbaccontract.RbacAdminService) *UpdatePermissionGroupUsecase {
	return &UpdatePermissionGroupUsecase{rbac: rbac}
}

// Execute 更新权限组
func (uc *UpdatePermissionGroupUsecase) Execute(ctx context.Context, in *view.UpdatePermissionGroupInput) error {
	id := in.ID.Int64()
	if id <= 0 {
		return errors.Sentinel(rbaccontract.ErrInvalidInput)
	}
	return uc.rbac.UpdatePermissionGroup(ctx, &rbacinput.UpdatePermissionGroupInput{
		ID:         id,
		Name:       in.Name,
		Remark:     in.Remark,
		OperatorID: in.OperatorID,
	})
}
