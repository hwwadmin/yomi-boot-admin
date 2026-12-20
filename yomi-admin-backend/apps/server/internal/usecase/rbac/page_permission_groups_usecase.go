package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbacinput "yomi-admin-backend/domains/rbac/pkg/shared/input"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// PagePermissionGroupsUsecase 权限组分页编排
type PagePermissionGroupsUsecase struct {
	rbac rbaccontract.RbacAdminService
}

// NewPagePermissionGroupsUsecase 创建权限组分页用例
func NewPagePermissionGroupsUsecase(rbac rbaccontract.RbacAdminService) *PagePermissionGroupsUsecase {
	return &PagePermissionGroupsUsecase{rbac: rbac}
}

// Execute 分页查询权限组
func (uc *PagePermissionGroupsUsecase) Execute(ctx context.Context, in *view.PagePermissionGroupsInput) (dto.PageOutput[view.PermissionGroupItem], error) {
	in.ValiPage()

	out, err := uc.rbac.PagePermissionGroups(ctx, &rbacinput.PagePermissionGroupsInput{
		Keyword:  in.Keyword,
		Status:   in.Status,
		Page:     in.Page,
		PageSize: in.PageSize,
	})
	if err != nil {
		return dto.PageOutput[view.PermissionGroupItem]{}, err
	}

	items := make([]view.PermissionGroupItem, 0, len(out.Items))
	for _, group := range out.Items {
		items = append(items, view.ToPermissionGroupItem(group))
	}
	return dto.NewPageOutput(items, out.Total), nil
}
