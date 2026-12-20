package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/errors"
)

// GetRoleUsecase 角色详情编排
type GetRoleUsecase struct {
	rbac rbaccontract.RbacAdminService
}

// NewGetRoleUsecase 创建角色详情用例
func NewGetRoleUsecase(rbac rbaccontract.RbacAdminService) *GetRoleUsecase {
	return &GetRoleUsecase{rbac: rbac}
}

// Execute 查询角色详情
func (uc *GetRoleUsecase) Execute(ctx context.Context, id int64) (*view.RoleDetailOutput, error) {
	if id <= 0 {
		return nil, errors.Sentinel(rbaccontract.ErrInvalidInput)
	}

	detail, err := uc.rbac.GetRole(ctx, id)
	if err != nil {
		return nil, err
	}
	return view.ToRoleDetailOutput(detail), nil
}
