# 开发约定

保持模块化单体。一个部署单元可以包含多个独立 Go 模块。新增业务先确定数据归属、入口、用例和公开契约，再参照同层代码实现。新增域按 [新增业务模块流程](yomi-admin-backend/新增业务模块流程.md) 操作。

## 后端

- 普通 Go 文件最多 500 行，`_test.go` 最多 700 行，包含注释和空行。接近上限时按职责在同包内拆分，保留必要注释，避免以 `part1`、`part2` 机械分段。
- 跨域只在应用层编排。域不导入其他域，即使目标是公开契约、枚举或共享类型。各域通过构造函数接收依赖。需要两域数据时在 usecase 调用双方的 service_contract。
- cmd 只启动应用。bootstrap 负责插件和 provider 装配。handler 与 consumer 负责协议适配并调用 usecase。中间件只做请求级策略。view 只表达传输结构和转换。
- usecase 管调用顺序、跨域事务与提交后动作。单域规则归 internal/service。不要串联不同 usecase 或在 support 建立第二套业务入口。
- service 经本域 internal/repo_contract 访问存储。具体查询和写入归 internal/repo。共享持久化能力归 yomi-boot-infra/database。生产代码只有各域 internal/repo 可使用 database/sqlkit，database/dbtest 仅供测试。禁止借助原始 SQL 读写其他域的表。
- pkg/shared 只定义本域公开数据类型。不要给公共类型、契约或通用工具添加 HTTP、数据库或应用装配依赖。
- 新域登记 go.work 和模块依赖，接入 bootstrap 的 wire。同步更新 OpenAPI、权限种子、前端类型和对应测试。不要在测试中维护第二份业务路由清单。

## 前端

- 业务放在 src/features/<模块>。请求由模块内 api.ts 封装，按已有模式使用 Query、hooks 和共享组件。
- 跨模块只通过对方的 index.ts 公开入口，并保持模块依赖无环。页面由 routes/router.tsx 装配。基础组件、公共工具和 stores 不得反向引用业务模块、布局和路由。
- 基础 UI 放在 components/ui，后台组合组件放在 components/admin。mock 由 main.tsx 按环境加载，生产模块不引用测试工具。

## 验证与变更

- 修改后端运行 `make -C yomi-admin-backend architecture`，修改前端运行 `pnpm --dir yomi-admin-web check:architecture`。接口或跨端变更同时运行两项和 `pnpm --dir yomi-admin-web lint`。按影响范围运行相应业务测试。
- 检查报错时优先调整代码归属、调用方向或补齐登记。不要为单个功能放宽规则、排除文件、复制实现或跳过检查。
- 需要调整架构时，说明原规则、新需求和依赖变化，随规则同步提供应当通过和应当拒绝的回归用例。后端规则见 [rules_test.go](yomi-admin-backend/apps/server/internal/architecture/rules_test.go)，前端规则见 [check-architecture.mjs](yomi-admin-web/scripts/check-architecture.mjs)。
- 评审时另外核对事务边界、表归属、业务规则位置与失败补偿。静态导入检查无法证明这些语义。
