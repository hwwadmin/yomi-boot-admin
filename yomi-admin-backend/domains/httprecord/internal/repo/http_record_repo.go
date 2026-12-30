// Package repo HTTP 访问记录仓储实现。
package repo

import (
	"context"
	"database/sql"
	"strings"
	"time"

	"yomi-admin-backend/domains/httprecord/internal/repo_contract"
	"yomi-admin-backend/domains/httprecord/pkg/shared/entity"
	"yomi-admin-backend/domains/httprecord/pkg/shared/enums"
	"yomi-admin-backend/persist/orm"

	"github.com/hwwadmin/yomi-boot-infra/database/dialect"
	"github.com/hwwadmin/yomi-boot-infra/database/sqlkit"
	"github.com/hwwadmin/yomi-boot-infra/database/sqlmeta"
	"github.com/hwwadmin/yomi-boot/errs"
)

type RecordRepo struct{ db *sql.DB }

var _ repo_contract.RecordRepo = (*RecordRepo)(nil)

func NewRecordRepo(db *sql.DB) *RecordRepo { return &RecordRepo{db: db} }

const (
	recordListColumns = `id, service_type, service_version, trace_parent, request_at, duration_ms,
        method, path, route, client_ip, user_id, client_type, status_code, biz_code, biz_msg`
	recordColumns = `id, service_type, service_version, trace_parent, request_at, duration_ms,
        method, path, route, query, client_ip, user_agent, request_headers, request_body,
        request_body_truncated, user_id, client_type, status_code, response_body,
        response_body_truncated, biz_code, biz_msg, create_time`
	recordsFrom = "FROM t_http_record WHERE delete_time IS NULL"
)

// 列表不读取请求、响应正文和其他详情字段。
func scanRecordList(row orm.Scanner) (*entity.Record, error) {
	var v entity.Record
	var requested time.Time
	if err := row.Scan(&v.ID, &v.ServiceType, &v.ServiceVersion, &v.TraceParent, &requested, &v.DurationMS,
		&v.Method, &v.Path, &v.Route, &v.ClientIP, &v.UserID, &v.ClientType, &v.StatusCode, &v.BizCode, &v.BizMsg); err != nil {
		return nil, err
	}
	v.RequestAt = requested.UnixMilli()
	return &v, nil
}

func scanRecord(row orm.Scanner) (*entity.Record, error) {
	var v entity.Record
	var requested, created time.Time
	err := row.Scan(&v.ID, &v.ServiceType, &v.ServiceVersion, &v.TraceParent, &requested, &v.DurationMS,
		&v.Method, &v.Path, &v.Route, &v.Query, &v.ClientIP, &v.UserAgent, &v.RequestHeaders, &v.RequestBody,
		&v.RequestBodyTruncated, &v.UserID, &v.ClientType, &v.StatusCode, &v.ResponseBody,
		&v.ResponseBodyTruncated, &v.BizCode, &v.BizMsg, &created)
	if err != nil {
		return nil, err
	}
	v.RequestAt, v.CreateTime = requested.UnixMilli(), created.UnixMilli()
	return &v, nil
}

// Create 在数据库内处理唯一键冲突，重复投递保留首条快照。
func (r *RecordRepo) Create(ctx context.Context, v *entity.Record) error {
	if v == nil {
		return errs.Sentinel(repo_contract.ErrInvalidRecord)
	}
	now := orm.Now(r.db)
	args := []any{
		v.ID, v.ServiceType, v.ServiceVersion, v.TraceParent, time.UnixMilli(v.RequestAt).UTC(), v.DurationMS,
		v.Method, v.Path, v.Route, v.Query, v.ClientIP, v.UserAgent, v.RequestHeaders, v.RequestBody,
		v.RequestBodyTruncated, v.UserID, v.ClientType, v.StatusCode, v.ResponseBody,
		v.ResponseBodyTruncated, v.BizCode, v.BizMsg, now, now,
	}
	query := "INSERT INTO t_http_record (" + recordColumns + ", update_time) VALUES " + sqlkit.Placeholders(len(args))
	if sqlmeta.Info(r.db).Dialect == dialect.Postgres {
		query += " ON CONFLICT DO NOTHING"
	} else {
		query += " ON DUPLICATE KEY UPDATE id = id"
	}
	return errs.Wrap(orm.Exec(ctx, r.db, query, args...), "写入访问记录失败")
}

func (r *RecordRepo) FindByID(ctx context.Context, id int64) (*entity.Record, bool, error) {
	const query = "SELECT " + recordColumns + " " + recordsFrom + " AND id = ?"
	item, found, err := orm.One(ctx, r.db, scanRecord, query, id)
	return item, found, errs.Wrap(err, "按主键查询访问记录失败")
}

func (r *RecordRepo) Page(ctx context.Context, filter *repo_contract.RecordFilter) ([]*entity.Record, int64, error) {
	if filter == nil {
		return nil, 0, errs.Sentinel(repo_contract.ErrInvalidRecord)
	}
	var f orm.Filter
	if keyword := strings.TrimSpace(filter.Keyword); keyword != "" {
		like := orm.LikeFull(keyword)
		f.AndLike("path LIKE ? OR route LIKE ? OR trace_parent LIKE ? OR client_ip LIKE ?", like, like, like, like)
	}
	if traceParent := strings.TrimSpace(filter.TraceParent); traceParent != "" {
		f.And("trace_parent = ?", traceParent)
	}
	if method := strings.TrimSpace(filter.Method); method != "" {
		f.And("method = ?", method)
	}
	if min, max, ok := enums.StatusCodeRange(enums.StatusClass(filter.StatusClass)); ok {
		f.And("status_code >= ? AND status_code < ?", min, max)
	}
	if filter.UserID > 0 {
		f.And("user_id = ?", filter.UserID)
	}
	if filter.StartTime > 0 {
		f.And("request_at >= ?", time.UnixMilli(filter.StartTime).UTC())
	}
	if filter.EndTime > 0 {
		f.And("request_at <= ?", time.UnixMilli(filter.EndTime).UTC())
	}
	items, total, err := orm.PageByID(ctx, r.db, scanRecordList, recordListColumns, "t_http_record", f, filter.Page, filter.PageSize,
		orm.OrderDesc("request_at"), orm.OrderDesc("id"))
	return items, total, errs.Wrap(err, "分页查询访问记录失败")
}
