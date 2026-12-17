# AGENTS.md

面向 AI Agent 与代码贡献者的开发指南。用户使用说明见 [README.md](./README.md)。

## 硬性约束

| 约束 | 说明 |
|------|------|
| **纯静态 SPA** | `next.config.ts` 启用 `output: "export"`，**禁止**添加 API Route、Server Action、SSR 数据获取 |
| **浏览器直连 GitCode** | 所有 GitCode 请求经 `lib/gitcode/client.ts` 的 `fetchGitCode()`，Token 从 `useAuth()` 读取 |
| **无 BFF** | 不可引入后端代理；CORS 限制需在客户端处理（如 Issue/PR 分页总数探测） |
| **GitHub Pages 兼容** | CI 构建设 `GITHUB_PAGES=true` 启用 `basePath=/gitcode-workbench`；新增路由须为静态可导出页面 |
| **禁止提交密钥** | `.token`、真实 PAT 等敏感文件不得入库 |

## 技术栈

- Next.js 15 App Router（静态导出）
- React 19 + TypeScript
- CSS Modules（无 Tailwind）
- Vitest + jsdom
- GitCode OpenAPI v5：`https://api.gitcode.com/api/v5`

## 目录结构

```
app/                    # 路由入口（薄包装，渲染 *Workbench）
components/
  dashboard/            # 组织级「我的」Issue/PR 双栏看板（无详情）
  issues/ pulls/ repos/ # 各模块 UI（Workbench + List + Detail + Filters）
  shell/                # AppShell、ModuleNav
  ui/                   # 通用组件（Button、Modal、TextInput…）
  auth/                 # Token 配置 UI
lib/
  auth/                 # AuthContext + localStorage
  workspace/            # WorkspaceContext + org/repo localStorage
  gitcode/              # fetchGitCode、map*、fetch*Detail、fetchRepoData、fetchOrg*
  dashboard/            # Dashboard 类型、queryLogic、渐进流（useProgressiveStreams）、关联 key、PR meta 合并
  issues/ pulls/ repos/ # 领域类型、queryLogic、Repository（如有）
tests/                  # 与 lib/ 镜像的单元测试
docs/superpowers/       # 设计文档与实现计划（参考用，非运行时依赖）
```

## 模块模式

三个工作台（Issues / Pulls / Repos）遵循相同骨架，新增模块请对齐：

```
app/{module}/page.tsx          → 渲染 {Module}Workbench
components/{module}/           → Workbench 编排 + 子组件
lib/{module}/types.ts          → 领域类型
lib/{module}/queryLogic.ts     → 纯函数筛选/排序（可单测）
lib/gitcode/map*.ts            → GitCode 原始 JSON → 领域类型
lib/gitcode/fetch*Detail.ts    → 详情/评论 API（Issues、Pulls）
lib/{module}/gitcode*Repository.ts  → 列表分页与 meta 拉取（Issues、Pulls）
```

**Repos 例外**：无 Repository 层，Workbench 直接调用 `lib/gitcode/fetchRepoData.ts` 与 `lib/repos/commitDiff.ts`。

**Dashboard 例外**：组织级双栏（左 Issue / 右 PR）；无详情面板。Issue 为企业级「我创建的 ∪ 我负责的」（`creator` / `assignee`，可筛一类）；PR 为 `author`。顶栏组织+仓库同一行输入。选中后对侧只显示关联项；行内可刷新 state/labels。列表走**渐进流**（`lib/dashboard/useProgressiveStreams.ts`）：首屏每流只拉 1 页 × `ORG_LIST_PER_PAGE`(20)，后台逐页补齐；翻页经 `ensureDisplayPage` 按需补拉；补齐前总数显示「N+」。单页 fetcher 为 `fetchOrgUserIssuesPage` / `fetchOrgUserPullsPage`。

### 共享上下文

- **`useWorkspace()`** — 当前 `org` / `repo` / `repoConfirmed`；`commitOrg(org)` 只改组织并保留 repo，**不**把 `repoConfirmed` 置 true。切换仓库时单仓 Workbench 须重置本地 state（见下节）。
- **`repoConfirmed`** — 仅本 SPA 会话内用户点击仓库「确认」（`commitRepo`）后为 true。从 localStorage 恢复 org/repo **不会**让 Issues/Pulls 自动发请求；Repos 仍可用已恢复的 org/repo。
- **`useAuth()`** — `token`、`username`、`ready`；401 时调用 `clearSession()`。
- **`RepoConfirmBar`** — Issues / Pulls / Repos 共用，写入 Workspace；Dashboard 用 `OrgConfirmBar`。Issues/Pulls 传入 `retainStoredRepo={repoConfirmed}`，初次打开不预填上次仓库。

### Workbench 状态约定

1. **workspace 绑定重置**：维护 `boundWorkspace` 与 `workspaceKey = org + repo`；不等时批量 reset filters/page/列表/error。
2. **请求取消**：`useEffect` 内创建 `AbortController`，cleanup 中 `abort()`。
3. **401 统一处理**：捕获 `GitCodeHttpError` 且 `status === 401` → `clearSession()` + 用户可读错误。
4. **meta 与列表分离加载**（Repos）：分支 meta 就绪后再拉 commit；分支切换时重置 page 与 pending scroll。
5. **避免 effect 循环**：默认分支与 state 初值相同时，用 `metaReadyKey` state（非 ref）触发 commit 加载。
6. **确认即刷新**：`commitRepo` / `commitOrg` 每次点击都会递增 `confirmEpoch`（即使 org/repo 未变）。Issue/PR 的 `queryKey` 含该值，因此顶栏「确认」会重拉列表。

## GitCode API 层

```typescript
// 所有请求入口
fetchGitCode(path, { token, searchParams?, signal? })

// 错误类型
GitCodeHttpError { status, message }

// 映射函数命名
mapGitCodeIssue / mapGitCodePull / mapGitCodeCommit / mapGitCodeComment
```

- 新增 API 调用：在 `lib/gitcode/` 添加 fetch/map，**不要**在组件内拼 URL。
- Issue/PR 列表：`total_count` / `total_page` 响应头常被 CORS 隐藏。Repository 接口为 `fetchPage(query, page, perPage, signal)` 单页拉取（返回 `{items, rawCount, perPage, capped}`），Workbench 经 `useProgressiveStreams` 渐进加载：首屏 1 页先渲染，后台逐页补齐，总数/总页随条数递增直到 exhausted；`capped`（达 `LIST_MAX_PAGES`(50) 仍满页）表示被截断。分页 UI 统一用 `components/workbench/EntityPager.tsx`，请求中禁用全部控件；列表刷新合并到筛选区确认按钮（`IssueFilters`/`PullFilters` 的 `onReload`）。修改分页时须读 `gitcodeIssueRepository.ts` / `gitcodePullRepository.ts`。
- Repos commit：`fetchAllCommits()` 最多 50 页 × 100 条；展示分页用 `sliceCommitPage()`。
- Repos commit 缓存：`lib/repos/commitCache.ts`，按 `org/repo/branch` 内存缓存；每个仓库（主仓 / Fork 各自独立）最多保留 **3 个分支**（LRU）；切换 workspace 时 `clearCommitCache()`。

## 测试

```bash
npm test                  # 全量
npm test -- --run tests/issues/…  # 单文件
```

| 测什么 | 放哪里 |
|--------|--------|
| 纯函数（queryLogic、commitDiff、map*） | `tests/{module}/` 或 `tests/gitcode/` |
| Mock 数据 | 仅测试用，`lib/issues/mockData.ts`、`mockIssueRepository.ts` |
| UI 组件 | 当前无 E2E；优先测 lib 纯函数 |

**常用测试仓库**：`openFuyao/e2e-auto-test`（默认分支 `main`）。本地 Token 放项目根 `.token`（已 gitignore），**勿提交**。

修改后至少运行 `npm test` 与 `npm run build`。

## UI 与样式

- 复用 `components/ui/` 现有组件，保持 CSS Modules 命名：`ComponentName.module.css`。
- 设计 Token 在 `app/globals.css` `:root`；样例页 `/design-system`。
- 中文 UI 文案；日期用 `toLocaleString("zh-CN", …)`。

## 设计文档

| 文档 | 内容 |
|------|------|
| `docs/superpowers/specs/2026-08-01-gitcode-workbench-design.md` | 整体工作台 |
| `docs/superpowers/specs/2026-08-02-gitcode-pulls-workbench-design.md` | PR 模块 |
| `docs/superpowers/specs/2026-08-02-gitcode-repos-workbench-design.md` | Repos 模块（Fork 对比、commit 分页与缓存） |
| `docs/superpowers/plans/` | 实现计划 |

实现新功能前先读相关 spec；**spec 与代码冲突时以代码为准**，但应更新 spec 或在本文件注明偏差。

## 提交规范

遵循现有 Conventional Commits：

```
feat: …    # 新功能
fix: …     # 缺陷修复
```

- 用户未明确要求时**不要**自动 commit / push。
- 按功能分 commit（如 PR 与 Repos 分开），勿提交 `.token`。

## 常见陷阱

1. **静态导出** — 不能用 `next/image` 优化、`headers()`、`cookies()`、动态 API。
2. **CORS 分页总数** — 勿假设响应头一定有 `total_count`。
3. **Repos 分支切换** — 主仓与 Fork commit 分 effect 加载，避免重复请求；切换分支重置 page。
4. **最后共有跳转** — 先 `pageForCommitIndex` 改页码，页渲染完成后再 increment `scrollToLastSharedToken` 触发滚动。
5. **PowerShell** — 本地命令用 `;` 链接，不用 `&&`；设置 env 用 `$env:VAR='value'`。

## 最小改动原则

- 只改与任务相关的文件；不重排无关代码。
- 新模块对齐 Issues/Pulls 模式，不引入新框架。
- 注释仅解释非显而易见的业务逻辑。
