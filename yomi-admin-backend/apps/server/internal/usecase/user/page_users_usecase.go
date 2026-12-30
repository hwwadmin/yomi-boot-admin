// Package user 用户管理编排
package user

import (
	"context"

	"yomi-admin-backend/apps/server/internal/view"
	"yomi-admin-backend/domains/user/service_contract"

	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"
	userinput "yomi-admin-backend/domains/user/pkg/shared/input"

	"github.com/hwwadmin/yomi-boot-infra/types/dto"
)

// PageUsersUsecase 用户分页编排
type PageUsersUsecase struct {
	users service_contract.UserService
	rbac  rbaccontract.RbacAdminService
}

// NewPageUsersUsecase 创建用户分页用例
func NewPageUsersUsecase(users service_contract.UserService, rbac rbaccontract.RbacAdminService) *PageUsersUsecase {
	return &PageUsersUsecase{users: users, rbac: rbac}
}

// Execute 分页查询用户
func (uc *PageUsersUsecase) Execute(ctx context.Context, in *view.PageUsersInput) (dto.PageOutput[view.UserItem], error) {
	in.ValiPage()

	var filterUserIDs []int64
	if roleID := in.RoleID.Int64(); roleID > 0 {
		ids, err := uc.rbac.ListUserIDsByRoleID(ctx, roleID)
		if err != nil {
			return dto.PageOutput[view.UserItem]{}, err
		}
		if len(ids) == 0 {
			return dto.NewPageOutput([]view.UserItem{}, 0), nil
		}
		filterUserIDs = ids
	}

	out, err := uc.users.Page(ctx, &userinput.PageUsersInput{
		Keyword:  in.Keyword,
		Username: in.Username,
		Status:   in.Status,
		UserIDs:  filterUserIDs,
		Page:     in.Page,
		PageSize: in.PageSize,
	})
	if err != nil {
		return dto.PageOutput[view.UserItem]{}, err
	}

	userIDs := make([]int64, 0, len(out.Items))
	for _, user := range out.Items {
		userIDs = append(userIDs, user.ID)
	}
	rolesByUser, err := uc.rbac.ListRolesByUserIDs(ctx, userIDs)
	if err != nil {
		return dto.PageOutput[view.UserItem]{}, err
	}

	items := make([]view.UserItem, 0, len(out.Items))
	for _, user := range out.Items {
		items = append(items, view.ToUserItem(user, rolesByUser[user.ID]))
	}
	return dto.NewPageOutput(items, out.Total), nil
}
