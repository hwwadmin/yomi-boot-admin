package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// GetPermissionGroupUsecase 权限组详情编排
type GetPermissionGroupUsecase struct {
	rbac rbaccontract.RbacAdminService
}

// NewGetPermissionGroupUsecase 创建权限组详情用例
func NewGetPermissionGroupUsecase(rbac rbaccontract.RbacAdminService) *GetPermissionGroupUsecase {
	return &GetPermissionGroupUsecase{rbac: rbac}
}

// Execute 查询权限组详情
func (uc *GetPermissionGroupUsecase) Execute(ctx context.Context, id int64) (*view.PermissionGroupDetailOutput, error) {
	if id <= 0 {
		return nil, errors.Sentinel(rbaccontract.ErrInvalidInput)
	}

	detail, err := uc.rbac.GetPermissionGroup(ctx, id)
	if err != nil {
		return nil, err
	}
	return view.ToPermissionGroupDetailOutput(detail), nil
}
