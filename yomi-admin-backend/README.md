# yomi-admin-backend

Yomi 管理后台后端使用 Go 1.26 和 `net/http`。前端在 `../yomi-admin-web`。

后端包含 `apps/server` 和 5 个业务域，共 6 个 Go 模块。各模块使用 `yomi-boot v1.0.4-rc.2` 和 `yomi-boot-infra/database v1.0.0-rc.3`，其他 Infra 子模块按需引入 `v1.0.0-rc.2`。只需检出 `yomi-boot-admin`，Go 会下载框架依赖。

## 环境要求

- Go 1.26
- MySQL 8（大集合查询使用 JSON_TABLE）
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

开发环境通过 `http.host` 和 `http.port` 限定服务只监听 `127.0.0.1:8080`。业务日志和访问日志由 `log` 配置控制。

[启动入口](apps/server/internal/bootstrap/server.go) 先加载 `standard.Config` 和 `biz`，校验 DB、Redis、Token 以及登录防护和验证码刷新需要的限流配置。`standard.Open` 打开基础设施，`provideModules` 直接接收数据库、事务、ID、缓存、锁、限流和会话接口。传入的 `*token.Service` 必须在编译期满足 `userusecase.SessionTokens`，包括 `ListByUserID`。

路由从 `biz.auth.public_paths` 一次生成令牌免验证路径和按方法区分的 RBAC 跳过清单。Admin 使用 `http_record.provider: memory`。关闭采集和消费时不创建记录队列。HTTP 停止接入、完成在途请求后，审计和访问记录队列排空，最后关闭共享连接。

各域的 provider 接收框架创建的 `*sql.DB`。仓储在本域 `internal/repo` 中写参数化 SQL，按列扫描结果。`yomi-boot-infra/database/sqlkit` 通过 `tx.Exec(ctx, pool)` 复用同一连接池绑定的事务，并处理 MySQL 和 PostgreSQL 的占位符。各域仓储指定软删除条件、排序字段、时间精度和分页参数。审计写入直接使用根连接池，业务回滚后仍保留记录。

仓储测试使用 `database/dbtest.Run`，通过 Testcontainers 启动 MySQL 和 PostgreSQL，每个用例使用独立测试库并执行对应的 `script/sql/schema_*.sql`。运行 `make test` 前请启动 Docker。

## 从 yomi-boot v1.0.2 升级

各模块使用同一版本的 `yomi-boot`。启动入口见 [cmd/main.go](apps/server/cmd/main.go)，业务装配见 [bootstrap.New](apps/server/internal/bootstrap/server.go)。使用外部配置文件时，请同步以下设置。

- 删除 `http.shutdown_timeout_seconds`。Admin 将 `app.Options.ShutdownTimeout` 设为 10 秒。自收到停机信号起，前 5 秒用于等待在途请求并依次排空 HTTP 入口、访问记录和审计队列。第 7.5 秒前停止后台任务，第 10 秒前按登记逆序释放资源。内存队列满或强制退出时仍可能丢失记录。
- 如果无法确认任务退出或资源释放结果，`Run` 返回包含 `app.ErrBusy` 的错误。保留尚未释放的全部资源，交给进程退出时回收。`Snapshot().Blockers` 记录触发保护的资源和阶段。
- `YOMI_ADMIN_HTTP_TRUSTED_PROXIES` 使用英文逗号分隔多个地址，例如 `127.0.0.1,::1`。原来传 JSON 数组的部署需要改成这个格式。直接在 YAML 里配置时也可使用原生列表。
- `http_record.provider=memory` 时，消费跟随 `http_record.enabled`。当前启动入口只接入内存队列。使用 Kafka 或 Redis Stream 需要在启动代码中显式构造发布和订阅端。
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

## 列表查询与存量库升级

新库的建表脚本已包含基础分页索引。已有库按方言选择一份增量脚本，先在副本核对原索引名称、建索引空间和写入开销。

- [MySQL 8](script/sql/migrations/002_list_indexes_mysql.sql) 在同一次 ALTER 中替换每张表的旧索引，按旧版建表脚本创建的库执行一次即可。不要在新库重复执行。
- [PostgreSQL](script/sql/migrations/002_list_indexes_pgsql.sql) 使用并发建索引，请在事务块外逐条执行。用户、访问记录和审计表如果经常使用包含搜索，可按表选用 [pg_trgm 索引](script/sql/migrations/003_search_trgm_pgsql.sql)，需要安装扩展的权限。短词和高命中率查询可能仍要扫描大量数据。GIN 会增加写入和存储开销。

用户列表和访问记录列表仍默认使用 `keyword` 包含匹配。勾选精确匹配后分别发送 `username` 和 `traceParent`，利用已有的登录名和链路索引。API 同时传入精确字段和 `keyword` 时，两者取交集。访问记录的时间范围仍然必填。

用户、访问记录和审计的分页总数仍为精确计数。跳页先按原排序定位当页 ID，再在同一条 SQL 内读取本页字段。角色筛选由应用层从 RBAC 获取成员 ID，在用户域内与其他条件一起过滤。大集合只占一个绑定参数，传输量仍随成员数增长。

## 常用命令

在 `yomi-admin-backend` 根目录执行：

```bash
make architecture  # 模块与依赖方向、启动计划、业务路由、OpenAPI 和权限目录
make check  # fmt + vet + lint，含 architecture
make test   # 单元测试
```

### 验证停机时的最后一次登录

[停机测试](apps/server/test/shutdown_test.go)在独立端口启动第二个实例，登录失败后立即停机，再从仍在运行的实例查询该请求的访问记录和两条审计记录。仅在隔离的测试环境运行，关闭登录验证码并开启访问记录和审计。

- `YOMI_TEST_BASE_URL` 指向已启动的测试服务。
- `YOMI_TEST_SHUTDOWN_CONFIG` 填第二个实例的配置文件绝对路径。两个实例共用测试数据库和 Redis，端口和 Snowflake worker ID 各自独立。
- `YOMI_TEST_SHUTDOWN_URL` 指向第二个实例的服务地址。

设置后执行 `go test -count=1 ./apps/server/test -run '^TestLoginImmediatelyBeforeShutdown$' -v`。未指定停机测试配置时会跳过此用例。

## 更多

新增业务模块的目录骨架与步骤见 [新增业务模块流程.md](./新增业务模块流程.md)。架构边界见 [开发约定](../AGENTS.md) 和 [依赖规则](apps/server/internal/architecture/rules_test.go)。

架构测试扫描所有平台和构建标签下的 Go 文件，跳过隐藏目录、vendor 与 testdata。普通 Go 文件最多 500 行，`_test.go` 最多 700 行。注释和空行均计入，末尾换行不额外计数。超限时按职责在同包内拆分。导入方向检查只针对非 `_test.go` 文件。

新业务域无需登记检查规则。直接运行 Go 测试时请加 `-count=1`，避免跨模块扫描复用测试缓存。
