// Package ormtest 为仓储测试提供独立的 MySQL 数据库。
package ormtest

import (
	"testing"
	"yomi-admin-backend/persist/orm"

	"github.com/hwwadmin/yomi-boot-infra/database/dbtest"
	"github.com/hwwadmin/yomi-boot-infra/database/dialect"
	"gorm.io/gorm"
)

func New(t testing.TB, models ...any) *gorm.DB {
	t.Helper()
	pool, cleanup := dbtest.New(t)
	t.Cleanup(cleanup)
	db, err := orm.Open(pool, dialect.MySQL)
	if err != nil {
		t.Fatal(err)
	}
	if err := db.AutoMigrate(models...); err != nil {
		t.Fatal(err)
	}
	return db
}
