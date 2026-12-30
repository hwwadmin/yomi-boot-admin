package orm

import (
	"context"
	"database/sql"
	"math"
	"strings"

	"github.com/hwwadmin/yomi-boot-infra/database/dialect"
	"github.com/hwwadmin/yomi-boot-infra/database/sqlmeta"
	"github.com/hwwadmin/yomi-boot-infra/types/dto"
	"github.com/hwwadmin/yomi-boot/errs"
	"github.com/jackc/pgx/v5"
)

// Filter 追加到仓储固定的 WHERE 条件之后。每组条件单独加括号，
// 避免关键字中的 OR 绕过删除标记和状态过滤。
type Filter struct {
	suffix  string
	args    []any
	hasLike bool
}

func (f *Filter) And(condition string, args ...any) {
	f.suffix += " AND (" + condition + ")"
	f.args = append(f.args, args...)
}

// AndLike 标记选择性依赖搜索词的条件。其余条件继续复用预编译计划。
func (f *Filter) AndLike(condition string, args ...any) {
	f.And(condition, args...)
	f.hasLike = true
}

// Page 统计和取数共用同一段 FROM ... WHERE ... 及参数。排序列只能由仓储指定。
func Page[T any](ctx context.Context, pool *sql.DB, scan func(Scanner) (T, error), columns, from string, filter Filter, page, size int, orders ...OrderClause) ([]T, int64, error) {
	return pageQuery(ctx, pool, scan, columns, from, "", filter, page, size, orders)
}

// PageByID 用于具有 id 主键和 delete_time 软删除列的单表。表名、列和排序由仓储指定。
// 有跳过行时只对 ID 分页，随后在同一条语句内读取本页列，避免逐行回表读取已跳过的数据。
func PageByID[T any](ctx context.Context, pool *sql.DB, scan func(Scanner) (T, error), columns, table string, filter Filter, page, size int, orders ...OrderClause) ([]T, int64, error) {
	if err := ValidateSQLIdentifier(table); err != nil {
		return nil, 0, err
	}
	from := "FROM " + table + " WHERE delete_time IS NULL"
	return pageQuery(ctx, pool, scan, columns, from, table, filter, page, size, orders)
}

func pageQuery[T any](ctx context.Context, pool *sql.DB, scan func(Scanner) (T, error), columns, from, table string, filter Filter, page, size int, orders []OrderClause) ([]T, int64, error) {
	order, err := orderBy(orders)
	if err != nil {
		return nil, 0, err
	}
	if page <= 0 {
		page = dto.DefaultPage
	}
	if size <= 0 {
		size = dto.DefaultPageSize
	}
	size = min(size, dto.MaxPageSize)
	base := " " + from + filter.suffix
	args := filter.args
	if filter.hasLike && sqlmeta.Info(pool).Dialect == dialect.Postgres {
		// pgx 复用通用计划时可能按时间索引扫描整个窗口，跳过更有选择性的三元组索引。
		// 仅本次查询使用未命名的参数化语句，不改变连接配置和事务状态。
		args = append([]any{pgx.QueryExecModeExec}, args...)
	}
	total, _, err := One(ctx, pool, Scalar[int64], "SELECT COUNT(*)"+base, args...)
	if err != nil {
		return nil, 0, errs.Wrap(err, "分页统计失败")
	}
	if total == 0 || int64(page-1) > math.MaxInt64/int64(size) {
		return []T{}, total, nil
	}
	offset := int64(page-1) * int64(size)
	if offset >= total {
		return []T{}, total, nil
	}
	window := base + order + " LIMIT ? OFFSET ?"
	query := "SELECT " + columns + window
	if table != "" && offset > 0 {
		// USING 合并两侧 id，外层重新排序，时间相同时仍按 id 稳定翻页。
		query = "SELECT " + columns + " FROM " + table + " JOIN (SELECT id" + window + ") AS page_ids USING (id)" + order
	}
	items, err := Many(ctx, pool, scan, query, append(args, size, offset)...)
	if err != nil {
		return nil, 0, errs.Wrap(err, "分页查询失败")
	}
	return items, total, nil
}

func orderBy(orders []OrderClause) (string, error) {
	if len(orders) == 0 {
		return "", errs.New("分页必须指定排序字段")
	}
	parts := make([]string, len(orders))
	for i, order := range orders {
		if err := order.validate(); err != nil {
			return "", errs.Wrap(err, "非法排序字段")
		}
		direction := " ASC"
		if order.Desc {
			direction = " DESC"
		}
		parts[i] = order.Column + direction
	}
	return " ORDER BY " + strings.Join(parts, ", "), nil
}
