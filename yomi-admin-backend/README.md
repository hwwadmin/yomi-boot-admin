# yomi-admin-backend

Yomi 管理后台后端：Go 1.26 + [yomi-boot v1.0.3-rc.2](https://github.com/hwwadmin/yomi-boot/tree/v1.0.3-rc.2)。前端在 `../yomi-admin-web`。

## 环境要求

- Go 1.26
- MySQL 8
- Redis 7

## 启动

1. 初始化数据库（先自行建库，库名与 `dev.yml` 的 `database` 一致，建议 utf8mb4；脚本不指定库名，执行时选中它。建表按数据库方言选 `schema_mysql.sql` 或 `schema_pgsql.sql`，`seed_*.sql` 按领域灌种子数据，按文件名顺序在建表之后执行，可重复执行；种子目前为 MySQL 方言）：

```bash
mysql -uroot -p -e "CREATE DATABASE IF NOT EXISTS yomi_admin DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -uroot -p -D yomi_admin < script/sql/schema_mysql.sql
for f in script/sql/seed_*.sql; do mysql -uroot -p -D yomi_admin < "$f"; done
```

PostgreSQL 用 `psql -U postgres -d yomi_admin -f script/sql/schema_pgsql.sql` 建表（种子 SQL 暂未提供 PG 版本）。

2. 按需修改 `apps/server/config/dev.yml` 里的 MySQL / Redis 连接，默认是 `127.0.0.1:3306` 和 `127.0.0.1:6379`。

3. 启动服务：

```bash
cd apps/server
YOMI_CONFIG=dev go run ./cmd
```

服务默认监听 `8080`。Gin 启动时默认隐藏调试警告和路由列表。需要查看路由时，设置 `GIN_MODE=debug` 后重新启动。业务日志和访问日志仍由 `log` 配置控制。

## 从 yomi-boot v1.0.2 升级

7 个 Go 模块使用同一版本。启动入口见 [cmd/main.go](apps/server/cmd/main.go)，业务装配见 [bootstrap.New](apps/server/internal/bootstrap/server.go)。使用外部配置文件时，请同步以下设置。

- 删除 `http.shutdown_timeout_seconds`。应用通过 `app.Options.ShutdownTimeout` 设置停机总预算，默认 10 秒。停机时先等待在途请求，再排空审计和访问记录队列，最后释放数据库等资源。内存队列满或强制退出时仍可能丢失记录。
- `YOMI_ADMIN_HTTP_TRUSTED_PROXIES` 使用英文逗号分隔多个地址，例如 `127.0.0.1,::1`。原来传 JSON 数组的部署需要改成这个格式。直接在 YAML 里配置时也可使用原生列表。
- `http_record.provider=memory` 时，消费跟随 `http_record.enabled`。若改用 Kafka 或 Redis Stream 并在本进程消费，须显式设置 `http_record.consumer.enabled=true`。
- 开启登录保护或将 `biz.captcha.refresh_interval_seconds` 设为正数时，须启用 `ratelimit.enabled`。启动前可在后端根目录运行 `go test ./apps/server/internal/bootstrap ./apps/server/internal/config` 校验仓库中的两套配置。

## 使用

健康检查：

```bash
curl http://127.0.0.1:8080/api/v1/health
```

内置超管账号 `admin / admin123`，登录拿 token：

```bash
curl -s -X POST http://127.0.0.1:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"admin123"}'
```

后续请求带上 `Authorization: Bearer <token>`。

- 接口文档（Swagger UI）：<http://127.0.0.1:8080/api/system/api-doc>
- 接口的 HTTP 状态码恒为 200，用响应里的 `code` 判断成败（`OK` 表示成功）。

## 常用命令

在 `yomi-admin-backend` 根目录执行：

```bash
make architecture  # 模块与依赖方向、启动计划、业务路由、OpenAPI 和权限目录
make check  # fmt + vet + lint，含 architecture
make test   # 单元测试
```

## 更多

新增业务模块的目录骨架与步骤见 [新增业务模块流程.md](./新增业务模块流程.md)。架构边界见 [开发约定](../AGENTS.md) 和 [依赖规则](apps/server/internal/architecture/rules_test.go)。

架构测试扫描所有平台和构建标签下的 Go 文件，跳过隐藏目录、vendor 与 testdata。普通 Go 文件最多 500 行，`_test.go` 最多 700 行。注释和空行均计入，末尾换行不额外计数。超限时按职责在同包内拆分。导入方向检查只针对非 `_test.go` 文件。

新业务域无需登记检查规则。直接运行 Go 测试时请加 `-count=1`，避免跨模块扫描复用测试缓存。
