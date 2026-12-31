// Package repo 用户域仓储实现。
package repo

import (
	"context"
	"database/sql"
	"strings"
	"time"
	"yomi-admin-backend/domains/user/internal/repo_contract"
	"yomi-admin-backend/domains/user/pkg/shared/entity"
	"yomi-admin-backend/domains/user/pkg/shared/input"

	db "github.com/hwwadmin/yomi-boot-infra/database"
	"github.com/hwwadmin/yomi-boot-infra/database/sqlkit"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	"github.com/hwwadmin/yomi-boot-infra/types/ptrutil"
	"github.com/hwwadmin/yomi-boot/errs"
)

type UserRepo struct{ db *sql.DB }

var _ repo_contract.UserRepo = (*UserRepo)(nil)

func NewUserRepo(db *sql.DB) *UserRepo { return &UserRepo{db: db} }

const (
	userColumns      = "id, username, nickname, email, phone, status, create_time, update_time"
	usersFrom        = "FROM t_user WHERE delete_time IS NULL"
	selectUser       = "SELECT " + userColumns + " " + usersFrom
	selectCredential = "SELECT " + userColumns + ", password_hash " + usersFrom
)

func scanUser(row sqlkit.Scanner) (*entity.User, error) {
	return readUser(row, nil)
}

func scanCredential(row sqlkit.Scanner) (*repo_contract.UserCredential, error) {
	var cred repo_contract.UserCredential
	user, err := readUser(row, &cred.PasswordHash)
	if err != nil {
		return nil, err
	}
	cred.User = user
	return &cred, nil
}

// 仅验密查询读取 password_hash。
func readUser(row sqlkit.Scanner, passwordHash *string) (*entity.User, error) {
	var u entity.User
	var created, updated time.Time
	dest := []any{&u.ID, &u.Username, &u.Nickname, &u.Email, &u.Phone, &u.Status, &created, &updated}
	if passwordHash != nil {
		dest = append(dest, passwordHash)
	}
	if err := row.Scan(dest...); err != nil {
		return nil, err
	}
	u.CreateTime, u.UpdateTime = created.UnixMilli(), updated.UnixMilli()
	return &u, nil
}

func (r *UserRepo) FindByID(ctx context.Context, id int64) (*entity.User, bool, error) {
	user, found, err := sqlkit.ScanOne(ctx, r.db, scanUser, selectUser+" AND id = ?", id)
	return user, found, errs.Wrap(err, "按主键查询用户失败")
}

func (r *UserRepo) FindUsersByIDs(ctx context.Context, ids []int64) ([]*entity.User, error) {
	if len(ids) == 0 {
		return nil, nil
	}
	users, err := sqlkit.ByIDs(ctx, r.db, scanUser, selectUser+" AND id IN", "", ids)
	return users, errs.Wrap(err, "批量查询用户失败")
}

func (r *UserRepo) FindCredentialByUsername(ctx context.Context, username string) (*repo_contract.UserCredential, bool, error) {
	cred, found, err := sqlkit.ScanOne(ctx, r.db, scanCredential, selectCredential+" AND username = ?", username)
	return cred, found, errs.Wrap(err, "按登录名查询用户失败")
}

func (r *UserRepo) FindCredentialByID(ctx context.Context, id int64) (*repo_contract.UserCredential, bool, error) {
	cred, found, err := sqlkit.ScanOne(ctx, r.db, scanCredential, selectCredential+" AND id = ?", id)
	return cred, found, errs.Wrap(err, "按主键查询用户失败")
}

// ExistsByUsername 已软删除的用户名仍占用唯一键。
func (r *UserRepo) ExistsByUsername(ctx context.Context, username string) (bool, error) {
	_, found, err := sqlkit.ScanOne(ctx, r.db, sqlkit.Scalar[int], "SELECT 1 FROM t_user WHERE username = ?", username)
	return found, errs.Wrap(err, "检查用户名是否存在失败")
}

func (r *UserRepo) Page(ctx context.Context, in input.PageUsersInput) ([]*entity.User, int64, error) {
	var filter sqlkit.Filter
	filter.And("delete_time IS NULL")
	filter.AndLike("username LIKE ? OR nickname LIKE ?", in.Keyword)
	if username := strings.TrimSpace(in.Username); username != "" {
		filter.And("username = ?", username)
	}
	if in.Status != "" {
		filter.And("status = ?", in.Status)
	}
	if len(in.UserIDs) > 0 {
		if err := filter.AndIDs(r.db, "id", in.UserIDs); err != nil {
			return nil, 0, errs.Wrap(err, "构造用户 ID 过滤条件失败")
		}
	}
	paging := dto.PageInput{Page: in.Page, PageSize: in.PageSize}
	paging.ValiPage()
	users, total, err := sqlkit.PageByID(ctx, r.db, scanUser, userColumns, "t_user", filter, paging.Page, paging.PageSize, sqlkit.OrderDesc("id"))
	return users, total, errs.Wrap(err, "分页查询用户失败")
}

func (r *UserRepo) Create(ctx context.Context, user *entity.User, passwordHash string, operatorID int64) error {
	const query = `INSERT INTO t_user
        (id, username, password_hash, nickname, email, phone, status, create_time, create_by, update_time, update_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
	now, by := sqlkit.NowUTC(r.db, time.Second, time.Millisecond), ptrutil.PtrFromInt64(operatorID)
	_, err := sqlkit.Exec(ctx, r.db, query, user.ID, user.Username, passwordHash, user.Nickname, user.Email, user.Phone,
		user.Status, now, by, now, by)
	if err != nil {
		if db.IsDuplicateKeyFor(r.db, err) {
			return errs.Sentinel(repo_contract.ErrDuplicatedKey)
		}
		return errs.Wrap(err, "创建用户失败")
	}
	user.CreateTime, user.UpdateTime = now.UnixMilli(), now.UnixMilli()
	return nil
}

func (r *UserRepo) Update(ctx context.Context, user *entity.User, operatorID int64) error {
	const query = `UPDATE t_user SET nickname = ?, email = ?, phone = ?, status = ?, update_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	_, err := sqlkit.Exec(ctx, r.db, query, user.Nickname, user.Email, user.Phone, user.Status, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), user.ID)
	return errs.Wrap(err, "更新用户失败")
}

func (r *UserRepo) UpdatePassword(ctx context.Context, id int64, passwordHash string, operatorID int64) error {
	const query = `UPDATE t_user SET password_hash = ?, update_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	_, err := sqlkit.Exec(ctx, r.db, query, passwordHash, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), id)
	return errs.Wrap(err, "更新用户密码失败")
}

func (r *UserRepo) SoftDelete(ctx context.Context, id, operatorID int64) error {
	const query = `UPDATE t_user SET delete_time = ?, delete_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	now := sqlkit.NowUTC(r.db, time.Second, time.Millisecond)
	_, err := sqlkit.Exec(ctx, r.db, query, now, ptrutil.PtrFromInt64(operatorID), now, id)
	return errs.Wrap(err, "删除用户失败")
}
