# yomi-admin-web

Yomi 管理后台前端：React 19 + TypeScript + Vite + Tailwind CSS v4 + Base UI。后端在 `../yomi-admin-backend`。

## 环境要求

- Node.js ≥ 22.18（或 ≥ 24.12）
- pnpm 10
- 运行 E2E 需要本机 Chrome（Playwright 使用 `channel: 'chrome'`）

## 启动

```bash
pnpm install
pnpm dev
```

打开 <http://127.0.0.1:25101>，用 `admin / admin123` 登录。默认连本地后端，先把 [后端](../yomi-admin-backend/README.md) 跑起来。

接口配置在 `.env.development`：

- `VITE_PROXY_TARGET` 指定开发环境中 `/api` 的代理目标，默认是 `http://127.0.0.1:8080`。
- `VITE_USE_MOCK=true`：不连后端，改走内置 MSW mock（登录也带验证码，按页面显示输入）。

## 常用命令

```bash
pnpm dev             # 本地开发
pnpm build           # 类型检查 + 生产构建（产物 dist/）
pnpm preview         # 本地预览构建产物
pnpm check:architecture # 业务模块入口与循环、依赖分层、规则回归
pnpm lint            # 架构检查、i18n / 错误码 / OpenAPI 类型对账 + ESLint
pnpm type-check      # tsc -b
pnpm test            # Vitest 单元测试
pnpm test:e2e        # Playwright E2E（自动启动 mock 模式 dev server）
pnpm format          # Prettier 格式化 src/ 与 scripts/
pnpm gen:api-types   # 从后端 openapi.yaml 生成 src/api/schema.d.ts
pnpm sync:error-codes # 从后端源码同步错误码列表与字典校验
```

## 技术栈

- UI：React 19、Base UI 无样式原语 + 源码内化组件、Tailwind CSS v4 `@theme` 语义 token、lucide-react 图标
- 路由与状态：React Router（hash 模式）、TanStack Query（服务端状态）、Zustand（界面与会话状态）
- 表单与校验：React Hook Form + Zod
- 国际化：i18next + react-i18next（zh-CN / en-US）
- Mock 与测试：MSW、Vitest + Testing Library、Playwright + axe-core
- 数据契约：`openapi-typescript` 从后端 `apps/server/api/openapi.yaml` 生成类型

## 目录结构

```text
src/
  app/               应用 Provider、QueryClient
  components/
    ui/              Base UI 之上的源码内化基础组件
    admin/           DataTable、PageHeader、RowActions、ConfirmProvider 等管理端组合组件
  features/          按业务域组织的页面、表单弹窗、二级弹窗与接口调用
  layouts/           AdminLayout、Sidebar、Navbar、面包屑与用户弹窗
  lib/               HTTP 客户端、错误码映射、幂等、权限、时间、通知
  i18n/              语言包与 i18next 初始化
  mocks/             MSW 内存数据与接口 handler
  routes/            静态路由元数据、路由守卫、路由表
  stores/            应用偏好与登录态
  styles/            Tailwind v4 token 与全局样式
  api/               生成的 OpenAPI 类型与错误码清单
e2e/                 Playwright 端到端与无障碍测试
scripts/             i18n、错误码、OpenAPI 类型对账脚本
```

## 依赖边界

按 [开发约定](../AGENTS.md) 组织模块。[检查脚本](scripts/check-architecture.mjs) 使用 TypeScript 解析导入、类型引用、再导出和动态导入。跨业务模块只通过 `features/<模块>/index.ts` 引用，页面由 `routes/router.tsx` 装配。业务请求在本模块 `api.ts` 封装。新增目录或依赖方向时同步维护正反例。

## 设计系统

- 设计 token 统一在 `src/styles/tailwind.css` 的 `:root` / `.dark` 与 `@theme inline` 中维护，业务组件只使用语义类名（`bg-surface`、`text-fg-muted`、`border-border`、`bg-primary` 等）。
- 视觉规范（参考概念图美化）：页面背景 `#F4F7FC`、卡片 `#FFFFFF`、主文字 `#1F2938`、品牌主色 `#2563EB`、成功色 `#399B75`、边框 `#E7ECF4`；卡片圆角 16px，按钮/输入控件高度 40px，侧栏展开宽度 240px；另有 success/warning/info/accent 软底 pastel 色板用于胶囊标签。次级文字使用 `#586579` / `#606B7B` 以保证 WCAG AA，成功色文字使用 `#1F7A59`。
- 布局规范：左侧栏保持浅蓝渐变与山形背景、`SYSTEM / AUDIT` 双语分区与扁平叶子菜单；右侧主区域为浅蓝灰背景、无页面大标题，系统用户页由白色工具栏卡片（搜索 288px/角色 192px/状态 160px + 重置 + 新增用户）与白色表格卡片组成；表格使用圆角浅灰表头、pastel 角色胶囊、状态 Switch、灰色内联图标操作，分页含范围统计、每页条数与跳页。
- 基础组件位于 `src/components/ui`，基于 Base UI 原语自行控制样式；不引入成品 UI 组件库或其他 headless 原语库。
- ESLint 禁止 Tailwind arbitrary values、裸色值和成品 UI 库导入。
- 开发环境访问 `/#/design` 可查看 design specimen 页面（token、基础组件、表格与弹层状态）。
- 支持浅色 / 深色主题与中英文切换；主题、语言、侧栏折叠状态分别持久化在 `yomi:theme`、`yomi:locale`、`yomi:sidebar-collapsed`。

## 接口约定与行为

- 响应包络为 `{ code, msg, timestamp, data }`；前端只按 `code` 判断成败并映射 `errors.codes.*` 文案，`msg` 只写入 console。
- 分页载荷 `data: { items, total }`；列表筛选与分页同步到 URL query。
- POST 请求默认 500ms 同参去重；创建类提交与改密携带 `X-Idempotency-Key`，失败重试复用同一键，成功后清空。
- Token 失效（401 或 `TOKEN_REQUIRED` 等错误码）统一清理登录态并回到登录页。
- 后端 nil slice 可能返回 `null`，接口层对数组字段做了归一化。

## 测试

- 单元测试覆盖权限路由工具、时间格式、错误码文案、HTTP 客户端去重/失效/分页等。
- E2E 使用 MSW mock 模式，覆盖登录 / 刷新恢复 / 改密 / 主题与语言切换 / 命令面板 / 各系统页面 CRUD 与弹窗 / 设计页；无障碍用例使用 axe-core 检查主要页面。
- 视觉验收基础：`pnpm test:e2e` 会生成失败截图；可在开发环境访问 `/design` 对比深浅色与中英文状态。
