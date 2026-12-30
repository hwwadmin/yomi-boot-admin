package orm_test

import (
	"context"
	"errors"
	"testing"
	"yomi-admin-backend/persist/orm"
	"yomi-admin-backend/persist/orm/ormtest"

	"github.com/hwwadmin/yomi-boot-infra/database/tx"
)

type item struct{ ID int64 }

func TestExecSharesSQLTransaction(t *testing.T) {
	db := ormtest.New(t, &item{})
	pool, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	runner := tx.NewLocalRunner(pool)
	cancel := errors.New("rollback")
	for _, tc := range []struct {
		id     int64
		result error
	}{{1, cancel}, {2, nil}} {
		err := runner.Run(t.Context(), func(ctx context.Context) error {
			if err := orm.Exec(ctx, db).Create(&item{ID: tc.id}).Error; err != nil {
				return err
			}
			var id int64
			if err := tx.Exec(ctx, pool).QueryRowContext(ctx, "SELECT id FROM items WHERE id = ?", tc.id).Scan(&id); err != nil {
				return err
			}
			if db.Statement.ConnPool != pool {
				t.Fatal("transaction leaked into root")
			}
			return tc.result
		})
		if !errors.Is(err, tc.result) {
			t.Fatal(err)
		}
	}
	var items []item
	if err := db.Find(&items).Error; err != nil {
		t.Fatal(err)
	}
	if len(items) != 1 || items[0].ID != 2 {
		t.Fatalf("unexpected rows: %v", items)
	}
}
