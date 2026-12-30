package orm

import (
	"context"
	"time"

	"github.com/hwwadmin/yomi-boot/errs"
	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"
)

// SuppressCanceledSQLLog 包装 GORM 日志器：上下文取消导致的查询失败不记错误日志。
func SuppressCanceledSQLLog(db *gorm.DB) *gorm.DB {
	if db == nil || db.Config == nil || db.Logger == nil {
		return db
	}
	if _, ok := db.Logger.(*canceledSQLLogger); ok {
		return db
	}
	db.Logger = &canceledSQLLogger{Interface: db.Logger}
	return db
}

// canceledSQLLogger 忽略上下文取消的 SQL 失败日志，其余日志委托原日志器。
type canceledSQLLogger struct {
	gormlogger.Interface
}

// LogMode 返回指定级别的包装日志器。
func (l *canceledSQLLogger) LogMode(level gormlogger.LogLevel) gormlogger.Interface {
	return &canceledSQLLogger{Interface: l.Interface.LogMode(level)}
}

// ParamsFilter 保留参数占位符，避免把登录信息和业务字段写入 SQL 日志。
func (*canceledSQLLogger) ParamsFilter(_ context.Context, sql string, _ ...any) (string, []any) {
	return sql, nil
}

// Trace 跳过上下文取消导致的失败，其余交给原日志器。
func (l *canceledSQLLogger) Trace(ctx context.Context, begin time.Time, fc func() (string, int64), err error) {
	if errs.Is(err, context.Canceled) {
		return
	}
	l.Interface.Trace(ctx, begin, fc, err)
}
