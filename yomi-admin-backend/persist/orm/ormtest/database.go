// Package ormtest 用正式建表脚本在两个独立的测试数据库上运行相同的仓储用例。
package ormtest

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
	"testing"

	"github.com/hwwadmin/yomi-boot-infra/database/dbtest"
)

func Run(t *testing.T, test func(*testing.T, *sql.DB)) {
	t.Helper()
	dir := schemaDir(t)
	t.Run("mysql", func(t *testing.T) {
		pool, cleanup := dbtest.New(t, dbtest.WithSQLFiles(filepath.Join(dir, "schema_mysql.sql")))
		t.Cleanup(cleanup)
		test(t, pool)
	})
	t.Run("postgres", func(t *testing.T) {
		schema, err := os.ReadFile(filepath.Join(dir, "schema_pgsql.sql"))
		if err != nil {
			t.Fatal(err)
		}
		port, name, cleanup := dbtest.PostgresStartInfo(t)
		t.Cleanup(cleanup)
		dsn := fmt.Sprintf("host=%s port=%d dbname=%s user=%s password=%s sslmode=disable",
			dbtest.Host, port, name, dbtest.PostgresUser, dbtest.PostgresPassword)
		pool, err := sql.Open("pgx", dsn)
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { _ = pool.Close() })
		if _, err := pool.ExecContext(t.Context(), string(schema)); err != nil {
			t.Fatal(err)
		}
		test(t, pool)
	})
}

func schemaDir(t testing.TB) string {
	t.Helper()
	dir, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	for ; dir != filepath.Dir(dir); dir = filepath.Dir(dir) {
		if _, err := os.Stat(filepath.Join(dir, "go.work")); err == nil {
			return filepath.Join(dir, "script", "sql")
		}
	}
	t.Fatal("未找到 yomi-admin-backend/go.work")
	return ""
}
