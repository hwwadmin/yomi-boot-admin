package orm

import (
	"context"
	"errors"
	"testing"
	"time"

	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"
)

// fakeGormLogger 记录 Trace 收到的错误
type fakeGormLogger struct {
	traces []error
}

var _ gormlogger.Interface = (*fakeGormLogger)(nil)

func (f *fakeGormLogger) LogMode(gormlogger.LogLevel) gormlogger.Interface { return f }

func (f *fakeGormLogger) Info(context.Context, string, ...any) {}

func (f *fakeGormLogger) Warn(context.Context, string, ...any) {}

func (f *fakeGormLogger) Error(context.Context, string, ...any) {}

func (f *fakeGormLogger) Trace(_ context.Context, _ time.Time, _ func() (string, int64), err error) {
	f.traces = append(f.traces, err)
}

// TestSuppressCanceledSQLLog 验证上下文取消的 SQL 失败不转发，普通失败仍委托原日志器
func TestSuppressCanceledSQLLog(t *testing.T) {
	base := &fakeGormLogger{}
	db := &gorm.DB{Config: &gorm.Config{Logger: base}}
	if got := SuppressCanceledSQLLog(db); got != db {
		t.Fatal("应返回原 DB 句柄")
	}
	SuppressCanceledSQLLog(db)

	db.Logger.Trace(context.Background(), time.Now(), nil, context.Canceled)
	if len(base.traces) != 0 {
		t.Fatalf("上下文取消不应记录 SQL 失败日志: %v", base.traces)
	}

	boom := errors.New("db down")
	boomed := db.Logger.LogMode(gormlogger.Warn)
	boomed.Trace(context.Background(), time.Now(), nil, boom)
	if len(base.traces) != 1 || !errors.Is(base.traces[0], boom) {
		t.Fatalf("普通 SQL 失败应委托原日志器: %v", base.traces)
	}
}
