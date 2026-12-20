package user

import (
	"context"
	"errors"
	"testing"
	"yomi-admin-backend/apps/server/internal/view"
	"yomi-admin-backend/domains/user/service_contract"

	rbacentity "yomi-admin-backend/domains/rbac/pkg/shared/entity"
	rbacenums "yomi-admin-backend/domains/rbac/pkg/shared/enums"
	rbaccontract "yomi-admin-backend/domains/rbac/service_contract"
	userentity "yomi-admin-backend/domains/user/pkg/shared/entity"
	userenums "yomi-admin-backend/domains/user/pkg/shared/enums"
	userinput "yomi-admin-backend/domains/user/pkg/shared/input"
	useroutput "yomi-admin-backend/domains/user/pkg/shared/output"

	"github.com/hwwadmin/yomi-boot/component/core/shared/dto"
)

type pageUsersUserStub struct {
	service_contract.UserService
	calls int
	got   *userinput.PageUsersInput
	out   *useroutput.PageUsersOutput
	err   error
}

func (s *pageUsersUserStub) Page(_ context.Context, in *userinput.PageUsersInput) (*useroutput.PageUsersOutput, error) {
	s.calls++
	s.got = in
	return s.out, s.err
}

type pageUsersRbacStub struct {
	rbaccontract.RbacAdminService
	roleID      int64
	userIDs     []int64
	pageErr     error
	rolesByUser map[int64][]*rbacentity.Role
	rolesErr    error
}

func (s *pageUsersRbacStub) ListUserIDsByRoleID(_ context.Context, roleID int64) ([]int64, error) {
	s.roleID = roleID
	return s.userIDs, s.pageErr
}

func (s *pageUsersRbacStub) ListRolesByUserIDs(_ context.Context, _ []int64) (map[int64][]*rbacentity.Role, error) {
	return s.rolesByUser, s.rolesErr
}

func TestPageUsersUsecaseResolvesRoleFilter(t *testing.T) {
	users := &pageUsersUserStub{
		out: &useroutput.PageUsersOutput{
			Items: []*userentity.User{
				{
					ID:         12,
					Username:   "alice",
					Nickname:   "Alice",
					Status:     userenums.UserStatusEnabled,
					CreateTime: 123,
				},
			},
			Total: 1,
		},
	}
	rbac := &pageUsersRbacStub{
		userIDs: []int64{12},
		rolesByUser: map[int64][]*rbacentity.Role{
			12: {{ID: 5, Code: "ops", Name: "Ops", Status: rbacenums.StatusEnabled}},
		},
	}
	uc := NewPageUsersUsecase(users, rbac)

	out, err := uc.Execute(context.Background(), &view.PageUsersInput{
		PageInput: dto.PageInput{Page: 1, PageSize: 10},
		Keyword:   "ali",
		RoleID:    dto.JSONInt64(5),
		Status:    userenums.UserStatusEnabled,
	})
	if err != nil {
		t.Fatalf("分页查询用户失败: %v", err)
	}
	if rbac.roleID != 5 {
		t.Fatalf("角色过滤未解析角色 ID: %d", rbac.roleID)
	}
	if users.calls != 1 || users.got == nil {
		t.Fatalf("用户查询调用次数不符: %d", users.calls)
	}
	if users.got.Keyword != "ali" || users.got.Status != userenums.UserStatusEnabled {
		t.Fatalf("筛选条件未透传: %+v", users.got)
	}
	if len(users.got.UserIDs) != 1 || users.got.UserIDs[0] != 12 {
		t.Fatalf("角色用户 ID 未透传: %v", users.got.UserIDs)
	}
	if out.Total != 1 || len(out.Items) != 1 || out.Items[0].ID != 12 {
		t.Fatalf("分页结果不符: %+v", out)
	}
	if roles := out.Items[0].Roles; len(roles) != 1 || roles[0].Code != "ops" {
		t.Fatalf("角色摘要不符: %+v", roles)
	}
}

func TestPageUsersUsecaseRoleWithoutUsersReturnsEmpty(t *testing.T) {
	users := &pageUsersUserStub{}
	rbac := &pageUsersRbacStub{}
	uc := NewPageUsersUsecase(users, rbac)

	out, err := uc.Execute(context.Background(), &view.PageUsersInput{
		PageInput: dto.PageInput{Page: 1, PageSize: 10},
		RoleID:    dto.JSONInt64(9),
	})
	if err != nil {
		t.Fatalf("空角色过滤不应报错: %v", err)
	}
	if users.calls != 0 {
		t.Fatalf("角色无用户时不应查询用户列表: %d", users.calls)
	}
	if out.Total != 0 || len(out.Items) != 0 {
		t.Fatalf("应返回空分页: %+v", out)
	}
}

func TestPageUsersUsecaseWithoutRoleFilter(t *testing.T) {
	users := &pageUsersUserStub{
		out: &useroutput.PageUsersOutput{
			Items: []*userentity.User{{ID: 1, Username: "admin", Status: userenums.UserStatusEnabled}},
			Total: 1,
		},
	}
	rbac := &pageUsersRbacStub{}
	uc := NewPageUsersUsecase(users, rbac)

	out, err := uc.Execute(context.Background(), &view.PageUsersInput{
		PageInput: dto.PageInput{Page: 2, PageSize: 20},
	})
	if err != nil {
		t.Fatalf("分页查询用户失败: %v", err)
	}
	if rbac.roleID != 0 || users.calls != 1 || users.got == nil {
		t.Fatalf("未按角色过滤时调用不符合预期: roleID=%d calls=%d", rbac.roleID, users.calls)
	}
	if len(users.got.UserIDs) != 0 || users.got.Page != 2 || users.got.PageSize != 20 {
		t.Fatalf("无角色过滤的分页入参不符: %+v", users.got)
	}
	if out.Total != 1 || len(out.Items) != 1 || out.Items[0].Username != "admin" {
		t.Fatalf("分页结果不符: %+v", out)
	}
}

func TestPageUsersUsecaseRoleLookupError(t *testing.T) {
	users := &pageUsersUserStub{}
	rbac := &pageUsersRbacStub{pageErr: errors.New("rbac unavailable")}
	uc := NewPageUsersUsecase(users, rbac)

	if _, err := uc.Execute(context.Background(), &view.PageUsersInput{
		PageInput: dto.PageInput{Page: 1, PageSize: 10},
		RoleID:    dto.JSONInt64(9),
	}); err == nil {
		t.Fatal("角色用户查询失败时应返回错误")
	}
	if users.calls != 0 {
		t.Fatalf("角色解析失败时不应继续查询用户: %d", users.calls)
	}
}
