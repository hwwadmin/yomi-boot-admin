package repo

import (
	"context"
	"database/sql"
	"errors"
	"slices"
	"testing"
	"yomi-admin-backend/domains/rbac/pkg/shared/entity"
	"yomi-admin-backend/domains/rbac/pkg/shared/enums"

	"github.com/hwwadmin/yomi-boot-infra/database/dbtest"
	"github.com/hwwadmin/yomi-boot-infra/database/tx"
)

func TestBindingBatchRollback(t *testing.T) {
	dbtest.Run(t, testSchema, func(t *testing.T, db *sql.DB) {
		r, ctx := NewRbacRepo(db), t.Context()
		old := []*entity.UserRoleRel{{ID: 1, UserID: 7, RoleID: 5}}
		if err := r.ReplaceUserRoles(ctx, 7, old, 1); err != nil {
			t.Fatal(err)
		}
		checkOld := func() {
			t.Helper()
			ids, err := r.ListRoleIDsByUserID(ctx, 7)
			if err != nil || !slices.Equal(ids, []int64{5}) {
				t.Fatalf("回滚后应只保留原绑定: ids=%v err=%v", ids, err)
			}
		}

		// 第一批 100 行成功，第二批在 (user_id,role_id) 唯一键上冲突。
		next := make([]*entity.UserRoleRel, 101)
		for i := range next {
			key := int64(i + 10)
			next[i] = &entity.UserRoleRel{ID: key, UserID: 7, RoleID: key}
		}
		next[100].RoleID = next[0].RoleID
		if err := r.ReplaceUserRoles(ctx, 7, next, 1); err == nil {
			t.Fatal("重复绑定应失败")
		}
		checkOld()

		// 嵌入业务事务时，仓储不能自行提交。
		next[100].RoleID = 110
		rollback := errors.New("rollback")
		err := tx.NewLocalRunner(db).Run(ctx, func(bound context.Context) error {
			if err := r.ReplaceUserRoles(bound, 7, next, 1); err != nil {
				return err
			}
			ids, err := r.ListRoleIDsByUserID(bound, 7)
			if err != nil || len(ids) != 101 || ids[100] != 110 {
				t.Fatalf("事务内缺少新绑定: ids=%v err=%v", ids, err)
			}
			return rollback
		})
		if !errors.Is(err, rollback) {
			t.Fatal(err)
		}
		checkOld()
		if err := r.ReplaceUserRoles(ctx, 7, nil, 1); err != nil {
			t.Fatal(err)
		}
		if ids, err := r.ListRoleIDsByUserID(ctx, 7); err != nil || len(ids) != 0 {
			t.Fatalf("空列表应清除绑定: ids=%v err=%v", ids, err)
		}
	})
}

func TestAuthGraphMatchesLiveBindings(t *testing.T) {
	dbtest.Run(t, testSchema, func(t *testing.T, db *sql.DB) {
		r := NewRbacRepo(db)
		err := tx.NewLocalRunner(db).Run(t.Context(), func(ctx context.Context) error {
			role := &entity.Role{ID: 1, Code: enums.RoleCodeSuperAdmin, Status: enums.StatusEnabled}
			group := &entity.PermissionGroup{ID: 2, Code: "group", Status: enums.StatusEnabled}
			permission := &entity.Permission{ID: 3, Code: "read", Type: enums.PermissionTypeAPI, HTTPMethod: "GET", HTTPPath: "/api/test", Status: enums.StatusEnabled}
			if err := r.CreateRole(ctx, role, 1); err != nil {
				return err
			}
			if err := r.CreatePermissionGroup(ctx, group, 1); err != nil {
				return err
			}
			if err := r.CreatePermission(ctx, permission, 1); err != nil {
				return err
			}
			if err := r.ReplaceUserRoles(ctx, 7, []*entity.UserRoleRel{{ID: 4, UserID: 7, RoleID: 1}}, 1); err != nil {
				return err
			}
			if err := r.ReplaceRoleGroups(ctx, 1, []*entity.RoleGroupRel{{ID: 5, RoleID: 1, GroupID: 2}}, 1); err != nil {
				return err
			}
			if err := r.ReplaceGroupPermissions(ctx, 2, []*entity.GroupPermissionRel{{ID: 6, GroupID: 2, PermissionID: 3}}, 1); err != nil {
				return err
			}

			graph, err := r.LoadAuthGraph(ctx)
			if err != nil {
				return err
			}
			if len(graph.Roles) != 1 || len(graph.PermissionGroups) != 1 || len(graph.Permissions) != 1 ||
				!slices.Equal(graph.UserRoles[7], []int64{1}) || !slices.Equal(graph.RoleGroups[1], []int64{2}) ||
				!slices.Equal(graph.GroupPermissions[2], []int64{3}) {
				t.Fatalf("事务内读取的六表快照不全: %+v", graph)
			}
			if ok, err := r.ExistsRouteAccess(ctx, 7, "GET", "/api/test"); err != nil || !ok {
				t.Fatalf("启用关系应可访问: ok=%v err=%v", ok, err)
			}
			active, err := tx.Require(ctx, db)
			if err != nil {
				return err
			}
			if _, err := active.ExecContext(ctx, "UPDATE t_rbac_user_role_rel SET delete_time=CURRENT_TIMESTAMP WHERE id=4"); err != nil {
				return err
			}
			graph, err = r.LoadAuthGraph(ctx)
			if err != nil {
				return err
			}
			if len(graph.UserRoles[7]) != 0 {
				t.Fatalf("快照包含软删除关系: %+v", graph.UserRoles)
			}
			if ok, err := r.ExistsRouteAccess(ctx, 7, "GET", "/api/test"); err != nil || ok {
				t.Fatalf("软删除关系仍可访问: ok=%v err=%v", ok, err)
			}
			if ok, err := r.UserHasEnabledSuperAdmin(ctx, 7); err != nil || ok {
				t.Fatalf("软删除关系仍命中超管: ok=%v err=%v", ok, err)
			}
			return nil
		})
		if err != nil {
			t.Fatal(err)
		}
	})
}
