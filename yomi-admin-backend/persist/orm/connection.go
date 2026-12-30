package orm

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/hwwadmin/yomi-boot-infra/database/dialect"
	"github.com/hwwadmin/yomi-boot-infra/database/tx"
	"gorm.io/driver/mysql"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// Open 使用框架创建和关闭的连接池，GORM 不再建立独立连接。
func Open(pool *sql.DB, kind dialect.DbType) (*gorm.DB, error) {
	if pool == nil {
		return nil, fmt.Errorf("orm: missing database pool")
	}
	var driver gorm.Dialector
	switch kind {
	case dialect.MySQL:
		driver = mysql.New(mysql.Config{Conn: pool, SkipInitializeWithVersion: true})
	case dialect.Postgres:
		driver = postgres.New(postgres.Config{Conn: pool})
	default:
		return nil, fmt.Errorf("orm: unsupported dialect %q", kind)
	}
	db, err := gorm.Open(driver, &gorm.Config{DisableAutomaticPing: true})
	if err != nil {
		return nil, err
	}
	SuppressCanceledSQLLog(db)
	return db, nil
}

// Exec 只在本次查询的会话绑定同一连接池的事务，保留根句柄供并发请求和独立审计使用。
func Exec(ctx context.Context, db *gorm.DB) *gorm.DB {
	q := db.WithContext(ctx)
	if pool, ok := db.ConnPool.(*sql.DB); ok {
		if active, ok := tx.FromContext(ctx, pool); ok {
			q.Statement.ConnPool = active
		}
	}
	return q
}
