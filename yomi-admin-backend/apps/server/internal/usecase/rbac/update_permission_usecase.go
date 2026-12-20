package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbacinput "yomi-admin-backend/domains/rbac/pkg/shared/input"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// UpdatePermissionUsecase 更新权限编排
type UpdatePermissionUsecase struct {
	rbac rbaccontract.RbacAdminService
}

// NewUpdatePermissionUsecase 创建更新权限用例
func NewUpdatePermissionUsecase(rbac rbaccontract.RbacAdminService) *UpdatePermissionUsecase {
	return &UpdatePermissionUsecase{rbac: rbac}
}

// Execute 更新权限
func (uc *UpdatePermissionUsecase) Execute(ctx context.Context, in *view.UpdatePermissionInput) error {
	id := in.ID.Int64()
	if id <= 0 {
		return errors.Sentinel(rbaccontract.ErrInvalidInput)
	}
	return uc.rbac.UpdatePermission(ctx, &rbacinput.UpdatePermissionInput{
		ID:         id,
		Name:       in.Name,
		UIPath:     in.UIPath,
		HTTPMethod: in.HTTPMethod,
		HTTPPath:   in.HTTPPath,
		Remark:     in.Remark,
		OperatorID: in.OperatorID,
	})
}
