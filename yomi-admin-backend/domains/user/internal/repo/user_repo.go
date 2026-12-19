// Package repo 用户域仓储实现
package repo

import (
	"context"
	"strings"
	"time"
	"yomi-admin-backend/domains/user/internal/repo_contract"
	"yomi-admin-backend/domains/user/pkg/shared/entity"
	"yomi-admin-backend/domains/user/pkg/shared/enums"
	"yomi-admin-backend/persist/orm"

	yomidb "github.com/hwwadmin/yomi-boot/component/common/db"
	"github.com/hwwadmin/yomi-boot/component/common/db/tx"
	"github.com/hwwadmin/yomi-boot/component/core/errors"
	sharedenums "github.com/hwwadmin/yomi-boot/component/core/shared/enums"
	"github.com/hwwadmin/yomi-boot/component/core/utils/ptrutil"

	"gorm.io/gorm"
)

// UserRepo 用户仓储实现
type UserRepo struct {
	orm.BaseRepository
	dbType sharedenums.DbType
}

var _ repo_contract.UserRepo = (*UserRepo)(nil)

// NewUserRepo 创建用户仓储
func NewUserRepo(d *gorm.DB, dbType sharedenums.DbType) *UserRepo {
	return &UserRepo{
		BaseRepository: orm.BaseRepository{DB: d},
		dbType:         dbType,
	}
}

// FindByID 按主键查询
func (r *UserRepo) FindByID(ctx context.Context, id int64) (*entity.User, bool, error) {
	var row userModel
	found, err := r.FirstByID(ctx, id, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按主键查询用户失败")
	}
	if !found {
		return nil, false, nil
	}
	return toUserEntity(&row), true, nil
}

// FindUsersByIDs 按主键批量查询；空入参返回空切片，已软删除的记录不返回
func (r *UserRepo) FindUsersByIDs(ctx context.Context, ids []int64) ([]*entity.User, error) {
	if len(ids) == 0 {
		return nil, nil
	}

	rows := make([]*userModel, 0, len(ids))
	if err := r.FindByIDs(ctx, ids, &userModel{}, &rows); err != nil {
		return nil, errors.Wrap(err, "批量查询用户失败")
	}

	users := make([]*entity.User, 0, len(rows))
	for _, row := range rows {
		users = append(users, toUserEntity(row))
	}
	return users, nil
}

// FindCredentialByUsername 按登录名查询验密凭证
func (r *UserRepo) FindCredentialByUsername(ctx context.Context, username string) (*repo_contract.UserCredential, bool, error) {
	var row userModel
	found, err := r.FirstByField(ctx, "username", username, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按登录名查询用户失败")
	}
	if !found {
		return nil, false, nil
	}
	return &repo_contract.UserCredential{
		User:         toUserEntity(&row),
		PasswordHash: row.PasswordHash,
	}, true, nil
}

// FindCredentialByID 按主键查询验密凭证
func (r *UserRepo) FindCredentialByID(ctx context.Context, id int64) (*repo_contract.UserCredential, bool, error) {
	var row userModel
	found, err := r.FirstByID(ctx, id, &row)
	if err != nil {
		return nil, false, errors.Wrap(err, "按主键查询用户失败")
	}
	if !found {
		return nil, false, nil
	}
	return &repo_contract.UserCredential{
		User:         toUserEntity(&row),
		PasswordHash: row.PasswordHash,
	}, true, nil
}

// ExistsByUsername 判断用户名是否存在（包含已软删除记录）
func (r *UserRepo) ExistsByUsername(ctx context.Context, username string) (bool, error) {
	var count int64
	err := tx.Exec(ctx, r.DB).
		Unscoped().
		Model(&userModel{}).
		Where("username = ?", username).
		Count(&count).Error
	if err != nil {
		return false, errors.Wrap(err, "检查用户名是否存在失败")
	}
	return count > 0, nil
}

// Page 分页查询用户
func (r *UserRepo) Page(ctx context.Context, keyword string, status enums.UserStatus, userIDs []int64, page, pageSize int) ([]*entity.User, int64, error) {
	query := tx.Exec(ctx, r.DB).Model(&userModel{})
	if keyword = strings.TrimSpace(keyword); keyword != "" {
		like := orm.LikeFull(keyword)
		query = query.Where("username LIKE ? OR nickname LIKE ?", like, like)
	}
	if status != "" {
		query = query.Where("status = ?", status)
	}
	if len(userIDs) > 0 {
		query = query.Where("id IN ?", userIDs)
	}

	var rows []*userModel
	total, err := r.CountPage(ctx, query, page, pageSize, &rows, orm.OrderDesc("id"))
	if err != nil {
		return nil, 0, errors.Wrap(err, "分页查询用户失败")
	}

	items := make([]*entity.User, 0, len(rows))
	for _, row := range rows {
		items = append(items, toUserEntity(row))
	}
	return items, total, nil
}

// Create 创建用户（主键为雪花 ID，由领域服务生成）
func (r *UserRepo) Create(ctx context.Context, user *entity.User, passwordHash string, operatorID int64) error {
	row := toUserModel(user, passwordHash, operatorID)
	if err := r.BaseRepository.Create(ctx, row); err != nil {
		if yomidb.IsDuplicateKey(err, r.dbType) {
			return errors.Sentinel(repo_contract.ErrDuplicatedKey)
		}
		return err
	}

	user.CreateTime = row.CreateTime.UnixMilli()
	user.UpdateTime = row.UpdateTime.UnixMilli()
	return nil
}

// Update 更新用户资料与状态
func (r *UserRepo) Update(ctx context.Context, user *entity.User, operatorID int64) error {
	updates := map[string]any{
		"nickname":  user.Nickname,
		"email":     user.Email,
		"phone":     user.Phone,
		"status":    user.Status,
		"update_by": ptrutil.PtrFromInt64(operatorID),
	}
	if err := r.UpdateByID(ctx, user.ID, &userModel{}, updates); err != nil {
		return errors.Wrap(err, "更新用户失败")
	}
	return nil
}

// UpdatePassword 只更新密码哈希与操作人，不动其他字段
func (r *UserRepo) UpdatePassword(ctx context.Context, id int64, passwordHash string, operatorID int64) error {
	updates := map[string]any{
		"password_hash": passwordHash,
		"update_by":     ptrutil.PtrFromInt64(operatorID),
	}
	if err := r.UpdateByID(ctx, id, &userModel{}, updates); err != nil {
		return errors.Wrap(err, "更新用户密码失败")
	}
	return nil
}

// SoftDelete 软删除用户
func (r *UserRepo) SoftDelete(ctx context.Context, id int64, operatorID int64) error {
	updates := map[string]any{
		"delete_time": time.Now(),
		"delete_by":   ptrutil.PtrFromInt64(operatorID),
	}
	if err := r.UpdateByID(ctx, id, &userModel{}, updates); err != nil {
		return errors.Wrap(err, "删除用户失败")
	}
	return nil
}
