// Package repo 操作审计日志仓储实现。
package repo

import (
	"context"
	"database/sql"
	"time"
	"yomi-admin-backend/domains/auditlog/internal/repo_contract"
	"yomi-admin-backend/domains/auditlog/pkg/shared/entity"

	"github.com/hwwadmin/yomi-boot-infra/database/sqlkit"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	"github.com/hwwadmin/yomi-boot/errs"
)

type AuditLogRepo struct{ db *sql.DB }

var _ repo_contract.AuditLogRepo = (*AuditLogRepo)(nil)

func NewAuditLogRepo(db *sql.DB) *AuditLogRepo { return &AuditLogRepo{db: db} }

const logColumns = `id, audit_id, phase, event_code, operator_id, operator_name, client_ip,
    target_type, target_id, result, biz_code, create_time`

func scanLog(row sqlkit.Scanner) (*entity.Log, error) {
	var log entity.Log
	var created time.Time
	err := row.Scan(&log.ID, &log.AuditID, &log.Phase, &log.EventCode, &log.OperatorID, &log.OperatorName,
		&log.ClientIP, &log.TargetType, &log.TargetID, &log.Result, &log.BizCode, &created)
	if err != nil {
		return nil, err
	}
	log.CreateTime = created.UnixMilli()
	return &log, nil
}

// Create 直接使用根连接池，业务事务回滚时仍保留审计记录。
func (r *AuditLogRepo) Create(ctx context.Context, log *entity.Log) error {
	if log == nil {
		return errs.New("审计日志实体不能为空")
	}
	const query = "INSERT INTO t_audit_log (" + logColumns + ", update_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
	_, err := r.db.ExecContext(ctx, sqlkit.Bind(r.db, query), log.ID, log.AuditID, log.Phase, log.EventCode,
		log.OperatorID, log.OperatorName, log.ClientIP, log.TargetType, log.TargetID, log.Result, log.BizCode,
		time.UnixMilli(log.CreateTime).UTC(), sqlkit.NowUTC(r.db, time.Second, time.Millisecond))
	return errs.Wrap(err, "写入审计日志失败")
}

func (r *AuditLogRepo) Page(ctx context.Context, filter *repo_contract.Filter) ([]*entity.Log, int64, error) {
	if filter == nil {
		return nil, 0, errs.New("审计日志分页过滤条件不能为空")
	}
	var f sqlkit.Filter
	f.And("delete_time IS NULL")
	// 只匹配落库快照，目标用户名由查询侧按 ID 回填。
	f.AndLike("operator_name LIKE ? OR client_ip LIKE ?", filter.Keyword)
	if filter.EventCode != "" {
		f.And("event_code = ?", filter.EventCode)
	}
	if filter.Phase != "" {
		f.And("phase = ?", filter.Phase)
	}
	if filter.Result != "" {
		f.And("result = ?", filter.Result)
	}
	if filter.AuditID > 0 {
		f.And("audit_id = ?", filter.AuditID)
	}
	if filter.StartTime > 0 {
		f.And("create_time >= ?", time.UnixMilli(filter.StartTime).UTC())
	}
	if filter.EndTime > 0 {
		f.And("create_time <= ?", time.UnixMilli(filter.EndTime).UTC())
	}
	paging := dto.PageInput{Page: filter.Page, PageSize: filter.PageSize}
	paging.ValiPage()
	items, total, err := sqlkit.PageByID(ctx, r.db, scanLog, logColumns, "t_audit_log",
		f, paging.Page, paging.PageSize, sqlkit.OrderDesc("create_time"), sqlkit.OrderDesc("id"))
	return items, total, errs.Wrap(err, "分页查询审计日志失败")
}
