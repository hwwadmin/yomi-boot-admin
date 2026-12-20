package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbacinput "yomi-admin-backend/domains/rbac/pkg/shared/input"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// PagePermissionsUsecase 权限分页编排
type PagePermissionsUsecase struct {
	rbac rbaccontract.RbacAdminService
}

// NewPagePermissionsUsecase 创建权限分页用例
func NewPagePermissionsUsecase(rbac rbaccontract.RbacAdminService) *PagePermissionsUsecase {
	return &PagePermissionsUsecase{rbac: rbac}
}

// Execute 分页查询权限目录
func (uc *PagePermissionsUsecase) Execute(ctx context.Context, in *view.PagePermissionsInput) (dto.PageOutput[view.PermissionItem], error) {
	in.ValiPage()

	out, err := uc.rbac.PagePermissions(ctx, &rbacinput.PagePermissionsInput{
		Keyword:  in.Keyword,
		Type:     in.Type,
		Status:   in.Status,
		Page:     in.Page,
		PageSize: in.PageSize,
	})
	if err != nil {
		return dto.PageOutput[view.PermissionItem]{}, err
	}

	items := make([]view.PermissionItem, 0, len(out.Items))
	for _, permission := range out.Items {
		items = append(items, view.ToPermissionItem(permission))
	}
	return dto.NewPageOutput(items, out.Total), nil
}
