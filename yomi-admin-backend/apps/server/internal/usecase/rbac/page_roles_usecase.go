package rbac

import (
	"context"
	"yomi-admin-backend/apps/server/internal/view"

	rbacinput "yomi-admin-backend/domains/rbac/pkg/shared/input"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"

	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

// PageRolesUsecase 角色分页编排
type PageRolesUsecase struct {
	rbac rbaccontract.RbacAdminService
}

// NewPageRolesUsecase 创建角色分页用例
func NewPageRolesUsecase(rbac rbaccontract.RbacAdminService) *PageRolesUsecase {
	return &PageRolesUsecase{rbac: rbac}
}

// Execute 分页查询角色
func (uc *PageRolesUsecase) Execute(ctx context.Context, in *view.PageRolesInput) (dto.PageOutput[view.RoleItem], error) {
	in.ValiPage()

	out, err := uc.rbac.PageRoles(ctx, &rbacinput.PageRolesInput{
		Keyword:  in.Keyword,
		Status:   in.Status,
		Page:     in.Page,
		PageSize: in.PageSize,
	})
	if err != nil {
		return dto.PageOutput[view.RoleItem]{}, err
	}

	items := make([]view.RoleItem, 0, len(out.Items))
	for _, role := range out.Items {
		items = append(items, view.ToRoleItem(role))
	}
	return dto.NewPageOutput(items, out.Total), nil
}
