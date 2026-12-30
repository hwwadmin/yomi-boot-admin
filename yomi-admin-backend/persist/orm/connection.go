package orm

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	db "github.com/hwwadmin/yomi-boot-infra/database"
	"github.com/hwwadmin/yomi-boot-infra/database/dialect"
	"github.com/hwwadmin/yomi-boot-infra/database/sqlkit"
	"github.com/hwwadmin/yomi-boot-infra/database/sqlmeta"
	"github.com/hwwadmin/yomi-boot-infra/database/tx"
	"github.com/hwwadmin/yomi-boot/logger"
)

// Scanner 让同一个列映射同时用于 sql.Row 和 sql.Rows。
type Scanner interface {
	Scan(...any) error
}

func Scalar[T any](row Scanner) (T, error) {
	var value T
	err := row.Scan(&value)
	return value, err
}

// Exec 仅使用当前连接池在上下文中绑定的事务。提交权仍归调用方。
func Exec(ctx context.Context, pool *sql.DB, query string, args ...any) error {
	start := time.Now()
	_, err := tx.Exec(ctx, pool).ExecContext(ctx, sqlkit.Bind(pool, query), args...)
	trace(ctx, pool, start, query, err)
	return err
}

// One 将 sql.ErrNoRows 映射为 found=false。扫描失败不返回部分数据。
func One[T any](ctx context.Context, pool *sql.DB, scan func(Scanner) (T, error), query string, args ...any) (T, bool, error) {
	start := time.Now()
	row := tx.Exec(ctx, pool).QueryRowContext(ctx, sqlkit.Bind(pool, query), args...)
	item, err := scan(row)
	trace(ctx, pool, start, query, err)
	if err != nil {
		var zero T
		if errors.Is(err, sql.ErrNoRows) {
			return zero, false, nil
		}
		return zero, false, err
	}
	return item, true, nil
}

func Many[T any](ctx context.Context, pool *sql.DB, scan func(Scanner) (T, error), query string, args ...any) (items []T, err error) {
	start := time.Now()
	defer func() { trace(ctx, pool, start, query, err) }()
	rows, err := tx.Exec(ctx, pool).QueryContext(ctx, sqlkit.Bind(pool, query), args...)
	if err != nil {
		return nil, err
	}
	defer func() { _ = rows.Close() }()
	items = make([]T, 0)
	for rows.Next() {
		item, err := scan(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

// 只记录固定模板和错误类型，避免驱动错误或参数泄露业务数据。
func trace(ctx context.Context, pool *sql.DB, start time.Time, query string, err error) {
	if err != nil {
		if !errors.Is(err, context.Canceled) && !errors.Is(err, sql.ErrNoRows) {
			logger.Error(ctx, "SQL 执行失败", "sql", query, "error_type", fmt.Sprintf("%T", err))
		}
		return
	}
	if slow := sqlmeta.Info(pool).Slow; slow > 0 && time.Since(start) > slow {
		logger.Warn(ctx, "慢 SQL", "sql", query, "elapsed_ms", time.Since(start).Milliseconds())
	}
}

func IsDuplicateKey(pool *sql.DB, err error) bool {
	return db.IsDuplicateKey(err, sqlmeta.Info(pool).Dialect)
}

// Now 与建表脚本中的审计列精度对齐，使创建时回填的时间与重新读取一致。
// PostgreSQL 的 timestamp 不带时区，统一写入 UTC。
func Now(pool *sql.DB) time.Time {
	if sqlmeta.Info(pool).Dialect == dialect.MySQL {
		return time.Now().UTC().Truncate(time.Second)
	}
	return time.Now().UTC().Truncate(time.Millisecond)
}
