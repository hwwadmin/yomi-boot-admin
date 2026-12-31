package repo

import (
	"database/sql"
	"fmt"
	"math"
	"testing"
	"yomi-admin-backend/domains/user/internal/repo_contract"
	"yomi-admin-backend/domains/user/pkg/shared/entity"
	"yomi-admin-backend/domains/user/pkg/shared/enums"
	"yomi-admin-backend/domains/user/pkg/shared/input"

	"github.com/hwwadmin/yomi-boot-infra/database/dbtest"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	"github.com/hwwadmin/yomi-boot/errs"
)

var testSchema = dbtest.SchemaFiles{
	MySQL:    "../../../../script/sql/schema_mysql.sql",
	Postgres: "../../../../script/sql/schema_pgsql.sql",
}

func TestUserRepoCRUD(t *testing.T) {
	dbtest.Run(t, testSchema, func(t *testing.T, db *sql.DB) {
		repo := NewUserRepo(db)
		ctx := t.Context()

		user := &entity.User{
			ID:       100000000000000001,
			Username: "admin",
			Nickname: "管理员",
			Email:    "admin@example.com",
			Phone:    "13800138000",
			Status:   enums.UserStatusEnabled,
		}
		if err := repo.Create(ctx, user, "hash", 100); err != nil {
			t.Fatalf("创建用户失败: %v", err)
		}
		if user.ID != 100000000000000001 {
			t.Fatalf("雪花 ID 未写入: %d", user.ID)
		}
		if user.CreateTime == 0 {
			t.Fatal("创建后未回填创建时间")
		}

		found, ok, err := repo.FindByID(ctx, user.ID)
		if err != nil || !ok {
			t.Fatalf("按 ID 查询失败: ok=%v err=%v", ok, err)
		}
		if found.Username != "admin" || found.CreateTime != user.CreateTime || found.UpdateTime != user.UpdateTime {
			t.Fatalf("查询结果不匹配: %+v", found)
		}

		cred, ok, err := repo.FindCredentialByUsername(ctx, "admin")
		if err != nil || !ok {
			t.Fatalf("按用户名查询凭证失败: ok=%v err=%v", ok, err)
		}
		if cred.PasswordHash != "hash" {
			t.Fatalf("密码哈希不匹配: %s", cred.PasswordHash)
		}

		items, total, err := repo.Page(ctx, input.PageUsersInput{Keyword: "adm", Page: 1, PageSize: 10})
		if err != nil {
			t.Fatalf("分页查询失败: %v", err)
		}
		if total != 1 || len(items) != 1 {
			t.Fatalf("分页结果不符合预期: total=%d items=%d", total, len(items))
		}

		user.Nickname = "新昵称"
		user.Status = enums.UserStatusDisabled
		if err := repo.Update(ctx, user, 100); err != nil {
			t.Fatalf("更新用户失败: %v", err)
		}
		updated, ok, err := repo.FindByID(ctx, user.ID)
		if err != nil || !ok {
			t.Fatalf("更新后查询失败: ok=%v err=%v", ok, err)
		}
		if updated.Nickname != "新昵称" || updated.Status != enums.UserStatusDisabled {
			t.Fatalf("更新未生效: %+v", updated)
		}

		if _, total, err := repo.Page(ctx, input.PageUsersInput{Status: enums.UserStatusEnabled, Page: 1, PageSize: 10}); err != nil || total != 0 {
			t.Fatalf("启用状态过滤不符: total=%d err=%v", total, err)
		}
		if items, total, err := repo.Page(ctx, input.PageUsersInput{Status: enums.UserStatusDisabled, Page: 1, PageSize: 10}); err != nil || total != 1 || len(items) != 1 {
			t.Fatalf("停用状态过滤不符: total=%d items=%d err=%v", total, len(items), err)
		}
		if _, total, err := repo.Page(ctx, input.PageUsersInput{UserIDs: []int64{user.ID}, Page: 1, PageSize: 10}); err != nil || total != 1 {
			t.Fatalf("用户 ID 过滤不符: total=%d err=%v", total, err)
		}
		if _, total, err := repo.Page(ctx, input.PageUsersInput{UserIDs: []int64{user.ID + 1}, Page: 1, PageSize: 10}); err != nil || total != 0 {
			t.Fatalf("不匹配用户 ID 应为空: total=%d err=%v", total, err)
		}

		duplicate := &entity.User{ID: 100000000000000002, Username: "admin", Nickname: "重复", Status: enums.UserStatusEnabled}
		err = repo.Create(ctx, duplicate, "hash", 100)
		if !errs.Is(err, repo_contract.ErrDuplicatedKey) {
			t.Fatalf("重复用户名期望 ErrDuplicatedKey，实际 %v", err)
		}

		if err := repo.SoftDelete(ctx, user.ID, 100); err != nil {
			t.Fatalf("软删除失败: %v", err)
		}
		if _, ok, err := repo.FindByID(ctx, user.ID); err != nil || ok {
			t.Fatalf("软删除后不应查到: ok=%v err=%v", ok, err)
		}

		exists, err := repo.ExistsByUsername(ctx, "admin")
		if err != nil {
			t.Fatalf("检查用户名失败: %v", err)
		}
		if !exists {
			t.Fatal("软删除后用户名仍应占用")
		}
	})
}

func TestUserRepoFiltersAndCredentials(t *testing.T) {
	dbtest.Run(t, testSchema, func(t *testing.T, db *sql.DB) {
		ctx := t.Context()
		r := NewUserRepo(db)
		for _, u := range []*entity.User{
			{ID: 1, Username: "a_b%", Nickname: "first", Status: enums.UserStatusEnabled},
			{ID: 501, Username: "axb1", Nickname: "a_b%", Status: enums.UserStatusDisabled},
			{ID: 502, Username: "axb2", Nickname: "last", Status: enums.UserStatusEnabled},
		} {
			if err := r.Create(ctx, u, "hash", 10); err != nil {
				t.Fatal(err)
			}
		}
		got, total, err := r.Page(ctx, input.PageUsersInput{Keyword: "a_b%", Status: enums.UserStatusDisabled})
		if err != nil || total != 1 || len(got) != 1 || got[0].ID != 501 {
			t.Fatalf("关键字与状态过滤错误: %v total=%d err=%v", got, total, err)
		}
		if _, total, err := r.Page(ctx, input.PageUsersInput{Keyword: "a_b%", Page: 1, PageSize: 10}); err != nil || total != 2 {
			t.Fatalf("通配符未按字面量匹配: total=%d err=%v", total, err)
		}
		if err := r.UpdatePassword(ctx, 501, "new", 20); err != nil {
			t.Fatal(err)
		}
		cred, ok, err := r.FindCredentialByID(ctx, 501)
		if err != nil || !ok || cred.PasswordHash != "new" || cred.User.Nickname != "a_b%" {
			t.Fatalf("密码更新异常: ok=%v err=%v", ok, err)
		}
		if err := r.SoftDelete(ctx, 501, 30); err != nil {
			t.Fatal(err)
		}
		if err := r.UpdatePassword(ctx, 501, "ignored", 40); err != nil {
			t.Fatal(err)
		}
		var hash string
		var updatedBy, deletedBy int64
		err = db.QueryRowContext(ctx, "SELECT password_hash, update_by, delete_by FROM t_user WHERE id=501").Scan(&hash, &updatedBy, &deletedBy)
		if err != nil || hash != "new" || updatedBy != 20 || deletedBy != 30 {
			t.Fatalf("软删除后应保留原凭证和操作人: update=%d delete=%d err=%v", updatedBy, deletedBy, err)
		}
		if _, found, err := r.FindCredentialByUsername(ctx, "axb1"); err != nil || found {
			t.Fatalf("已删除账号仍可读取凭证: found=%v err=%v", found, err)
		}
		ids := make([]int64, 502)
		for i := range ids {
			ids[i] = int64(i + 1)
		}
		users, err := r.FindUsersByIDs(ctx, append(ids, 1))
		if err != nil || len(users) != 2 || users[0].ID != 1 || users[1].ID != 502 {
			t.Fatalf("跨批次去重或软删除过滤失败: %v err=%v", users, err)
		}
	})
}

func TestUserPageLargeRole(t *testing.T) {
	dbtest.Run(t, testSchema, func(t *testing.T, db *sql.DB) {
		ctx, r := t.Context(), NewUserRepo(db)
		// 相邻 ID 超过浮点精确表示范围，确保 JSON_TABLE 和 bigint[] 不损失精度。
		const base int64 = 1890000000000000000
		ids := make([]int64, 65536)
		for i := range ids {
			ids[i] = base + 2*int64(i)
		}
		for _, delta := range []int64{0, 2, 4, 5, 6, 8, 10, 12} {
			u := &entity.User{ID: base + delta, Username: fmt.Sprintf("name%d", delta), Nickname: "a_%", Status: enums.UserStatusEnabled}
			switch delta {
			case 8:
				u.Status = enums.UserStatusDisabled
			case 10:
				u.Nickname = "axb"
			}
			if err := r.Create(ctx, u, "hash", 1); err != nil {
				t.Fatal(err)
			}
		}
		if err := r.SoftDelete(ctx, base+12, 1); err != nil {
			t.Fatal(err)
		}
		// 5 不属于角色，8 被禁用，10 不匹配，12 已删除。重复绑定不能放大总数。
		filter := input.PageUsersInput{UserIDs: append(ids, base+2), Keyword: "a_%", Status: enums.UserStatusEnabled, PageSize: 2}
		for i, want := range [][]int64{{6, 4}, {2, 0}, {}} {
			filter.Page = i + 1
			items, total, err := r.Page(ctx, filter)
			if err != nil || total != 4 || len(items) != len(want) {
				t.Fatalf("page %d: total=%d len=%d err=%v", filter.Page, total, len(items), err)
			}
			for j, delta := range want {
				if items[j].ID != base+delta {
					t.Fatalf("page %d: item %d id=%d want=%d", filter.Page, j, items[j].ID, base+delta)
				}
			}
		}
		filter.Page, filter.Username = 1, " name2 "
		items, total, err := r.Page(ctx, filter)
		if err != nil || total != 1 || len(items) != 1 || items[0].ID != base+2 {
			t.Fatalf("精确用户名与角色联合过滤错误: total=%d err=%v", total, err)
		}
		filter.Username = "name"
		if _, total, err := r.Page(ctx, filter); err != nil || total != 0 {
			t.Fatalf("用户名不应匹配前缀: total=%d err=%v", total, err)
		}
	})
}

// 默认值和上限由后台的分页契约决定，数据库工具只接收校验后的页码和条数。
func TestUserPageBounds(t *testing.T) {
	dbtest.Run(t, testSchema, func(t *testing.T, pool *sql.DB) {
		ctx, r := t.Context(), NewUserRepo(pool)
		const count = dto.MaxPageSize + 1
		for i := 1; i <= count; i++ {
			u := &entity.User{ID: int64(i), Username: fmt.Sprintf("user%d", i), Status: enums.UserStatusEnabled}
			if err := r.Create(ctx, u, "hash", 1); err != nil {
				t.Fatal(err)
			}
		}
		for _, tc := range []struct{ page, size, want int }{
			{0, -1, dto.DefaultPageSize},
			{1, count, dto.MaxPageSize},
			{2, count, 1},
			{math.MaxInt, dto.MaxPageSize, 0},
		} {
			users, total, err := r.Page(ctx, input.PageUsersInput{Page: tc.page, PageSize: tc.size})
			if err != nil || total != count || users == nil || len(users) != tc.want {
				t.Fatalf("page=%d size=%d: total=%d len=%d err=%v", tc.page, tc.size, total, len(users), err)
			}
		}
	})
}
