package orm_test

import (
	"context"
	"database/sql"
	"errors"
	"slices"
	"testing"
	"yomi-admin-backend/persist/orm"
	"yomi-admin-backend/persist/orm/ormtest"

	"github.com/hwwadmin/yomi-boot-infra/database/tx"
)

func TestExecSharesSQLTransaction(t *testing.T) {
	ormtest.Run(t, func(t *testing.T, pool *sql.DB) {
		if _, err := pool.ExecContext(t.Context(), "CREATE TABLE items (id BIGINT PRIMARY KEY)"); err != nil {
			t.Fatal(err)
		}
		runner := tx.NewLocalRunner(pool)
		cancel := errors.New("rollback")
		for _, tc := range []struct {
			id     int64
			result error
		}{{1, cancel}, {2, nil}} {
			err := runner.Run(t.Context(), func(ctx context.Context) error {
				if err := orm.Exec(ctx, pool, "INSERT INTO items (id) VALUES (?)", tc.id); err != nil {
					return err
				}
				id, ok, err := orm.One(ctx, pool, orm.Scalar[int64], "SELECT id FROM items WHERE id = ?", tc.id)
				if err != nil || !ok || id != tc.id {
					t.Fatalf("事务内读取 id=%d ok=%v err=%v", id, ok, err)
				}
				var count int
				if err := pool.QueryRowContext(ctx, "SELECT COUNT(*) FROM items").Scan(&count); err != nil || count != 0 {
					t.Fatalf("根连接不应看到未提交数据 count=%d err=%v", count, err)
				}
				return tc.result
			})
			if !errors.Is(err, tc.result) {
				t.Fatal(err)
			}
		}
		items, err := orm.Many(t.Context(), pool, orm.Scalar[int64], "SELECT id FROM items")
		if err != nil || !slices.Equal(items, []int64{2}) {
			t.Fatalf("unexpected rows: %v err=%v", items, err)
		}

		ctx, stop := context.WithCancel(t.Context())
		stop()
		if err := orm.Exec(ctx, pool, "DELETE FROM items"); !errors.Is(err, context.Canceled) {
			t.Fatalf("已取消的写入应返回 context.Canceled, got %v", err)
		}
		if _, err := orm.Many(t.Context(), pool, orm.Scalar[int64], "SELECT 'bad' FROM items"); err == nil {
			t.Fatal("列类型转换失败应返回错误")
		}
		if inUse := pool.Stats().InUse; inUse != 0 {
			t.Fatalf("未释放 %d 条连接", inUse)
		}
	})
}
