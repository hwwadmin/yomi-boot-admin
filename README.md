# yomi-boot-admin

一个企业级管理后台的脚手架，前后端分离，开箱即用。

## 组成

| 目录 | 说明 |
|---|---|
| `yomi-admin-backend/` | 后端，Go + [yomi-boot](https://github.com/hwwadmin/yomi-boot) |
| `yomi-admin-web/` | 前端，React 19 + TypeScript + Vite + Tailwind CSS v4 + Base UI |


更细的说明看 [后端 README](yomi-admin-backend/README.md) 和 [前端 README](yomi-admin-web/README.md)。

## 架构检查

开发约定见 [AGENTS.md](AGENTS.md)。在仓库根目录运行以下只读检查，无需启动应用、MySQL 或 Redis。

```bash
make -C yomi-admin-backend architecture
pnpm --dir yomi-admin-web check:architecture
```

后端检查模块登记、分层依赖、实际业务路由与 OpenAPI、权限目录的一致性。前端检查模块公开入口、跨模块循环依赖和公共层依赖方向。两项检查也分别进入 `make lint` 和 `pnpm lint`，推送及 PR 由 [Architecture 工作流](.github/workflows/architecture.yml) 执行。

## 许可证

本项目采用 [Apache License 2.0](./LICENSE) 开源许可。
