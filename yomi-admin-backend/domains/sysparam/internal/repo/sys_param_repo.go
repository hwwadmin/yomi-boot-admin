// Package repo 系统参数仓储实现。
package repo

import (
	"context"
	"database/sql"
	"time"
	"yomi-admin-backend/domains/sysparam/internal/repo_contract"
	"yomi-admin-backend/domains/sysparam/pkg/shared/entity"
	"yomi-admin-backend/domains/sysparam/pkg/shared/enums"

	db "github.com/hwwadmin/yomi-boot-infra/database"
	"github.com/hwwadmin/yomi-boot-infra/database/sqlkit"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	"github.com/hwwadmin/yomi-boot-infra/types/ptrutil"
	"github.com/hwwadmin/yomi-boot/errs"
)

type SysParamRepo struct{ db *sql.DB }

var _ repo_contract.SysParamRepo = (*SysParamRepo)(nil)

func NewSysParamRepo(db *sql.DB) *SysParamRepo { return &SysParamRepo{db: db} }

const (
	paramColumns = "id, param_key, param_value, value_type, name, remark, status, create_time, update_time"
	paramsFrom   = "FROM t_sys_param WHERE delete_time IS NULL"
	selectParam  = "SELECT " + paramColumns + " " + paramsFrom
)

func scanParam(row sqlkit.Scanner) (*entity.Param, error) {
	var p entity.Param
	var created, updated time.Time
	if err := row.Scan(&p.ID, &p.Key, &p.Value, &p.ValueType, &p.Name, &p.Remark, &p.Status, &created, &updated); err != nil {
		return nil, err
	}
	p.CreateTime, p.UpdateTime = created.UnixMilli(), updated.UnixMilli()
	return &p, nil
}

func (r *SysParamRepo) Page(ctx context.Context, filter *repo_contract.ParamFilter) ([]*entity.Param, int64, error) {
	if filter == nil {
		return nil, 0, errs.New("参数分页过滤条件不能为空")
	}
	var f sqlkit.Filter
	f.AndLike("param_key LIKE ? OR name LIKE ? OR remark LIKE ?", filter.Keyword)
	if filter.Status != "" {
		f.And("status = ?", filter.Status)
	}
	if filter.ValueType != "" {
		f.And("value_type = ?", filter.ValueType)
	}
	paging := dto.PageInput{Page: filter.Page, PageSize: filter.PageSize}
	paging.ValiPage()
	items, total, err := sqlkit.Page(ctx, r.db, scanParam, paramColumns, paramsFrom, f, paging.Page, paging.PageSize, sqlkit.OrderDesc("id"))
	return items, total, errs.Wrap(err, "分页查询系统参数失败")
}

func (r *SysParamRepo) FindByID(ctx context.Context, id int64) (*entity.Param, bool, error) {
	p, found, err := sqlkit.ScanOne(ctx, r.db, scanParam, selectParam+" AND id = ?", id)
	return p, found, errs.Wrap(err, "按主键查询系统参数失败")
}

func (r *SysParamRepo) FindByKey(ctx context.Context, key string) (*entity.Param, bool, error) {
	p, found, err := sqlkit.ScanOne(ctx, r.db, scanParam, selectParam+" AND param_key = ?", key)
	return p, found, errs.Wrap(err, "按键查询系统参数失败")
}

func (r *SysParamRepo) GetEnabledByKey(ctx context.Context, key string) (*entity.Param, bool, error) {
	p, found, err := sqlkit.ScanOne(ctx, r.db, scanParam, selectParam+" AND param_key = ? AND status = ?", key, enums.StatusEnabled)
	return p, found, errs.Wrap(err, "查询系统参数失败")
}

func (r *SysParamRepo) FindEnabledByKeys(ctx context.Context, keys []string) ([]*entity.Param, error) {
	if len(keys) == 0 {
		return nil, nil
	}
	args := make([]any, 1, len(keys)+1)
	args[0] = enums.StatusEnabled
	for _, key := range keys {
		args = append(args, key)
	}
	query := selectParam + " AND status = ? AND param_key IN " + sqlkit.Placeholders(len(keys))
	items, err := sqlkit.ScanMany(ctx, r.db, scanParam, query, args...)
	return items, errs.Wrap(err, "批量查询系统参数失败")
}

func (r *SysParamRepo) CreateParam(ctx context.Context, param *entity.Param, operatorID int64) error {
	if param == nil {
		return errs.New("参数实体不能为空")
	}
	const query = `INSERT INTO t_sys_param
        (id, param_key, param_value, value_type, name, remark, status, create_time, update_time, create_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
	now := sqlkit.NowUTC(r.db, time.Second, time.Millisecond)
	_, err := sqlkit.Exec(ctx, r.db, query, param.ID, param.Key, param.Value, param.ValueType, param.Name, param.Remark, param.Status,
		now, now, ptrutil.PtrFromInt64(operatorID))
	if err != nil {
		if db.IsDuplicateKeyFor(r.db, err) {
			return errs.Sentinel(repo_contract.ErrDuplicatedKey)
		}
		return errs.Wrap(err, "创建系统参数失败")
	}
	param.CreateTime, param.UpdateTime = now.UnixMilli(), now.UnixMilli()
	return nil
}

// UpdateParam 更新值、名称与备注，保留原键和值类型。
func (r *SysParamRepo) UpdateParam(ctx context.Context, param *entity.Param, operatorID int64) error {
	const query = `UPDATE t_sys_param SET param_value = ?, name = ?, remark = ?, update_by = ?, update_time = ?
        WHERE id = ? AND delete_time IS NULL`
	_, err := sqlkit.Exec(ctx, r.db, query, param.Value, param.Name, param.Remark, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), param.ID)
	return errs.Wrap(err, "更新系统参数失败")
}

func (r *SysParamRepo) UpdateParamStatus(ctx context.Context, id int64, status enums.Status, operatorID int64) error {
	const query = "UPDATE t_sys_param SET status = ?, update_by = ?, update_time = ? WHERE id = ? AND delete_time IS NULL"
	_, err := sqlkit.Exec(ctx, r.db, query, status, ptrutil.PtrFromInt64(operatorID), sqlkit.NowUTC(r.db, time.Second, time.Millisecond), id)
	return errs.Wrap(err, "更新系统参数状态失败")
}

func (r *SysParamRepo) DeleteParam(ctx context.Context, id int64) error {
	_, err := sqlkit.Exec(ctx, r.db, "DELETE FROM t_sys_param WHERE id = ?", id)
	return errs.Wrap(err, "删除系统参数失败")
}
