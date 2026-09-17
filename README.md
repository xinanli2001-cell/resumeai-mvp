# ResumeAI｜AI 简历修改工作台

ResumeAI 帮助求职者把个人经历整理为可复用素材，再围绕目标职位生成、审核和编辑简历。AI 输出先作为草稿，用户确认或修改后才进入简历；产品不提供简历评分。

**本仓库已包含应用代码。** 应用位于 [`web/`](web/)，包含信息库、JD 匹配、经历改写、简历编辑、浏览器打印 PDF、邀请码与额度管理。它是持续迭代的 MVP，代码存在、自动化检查通过和正式上线验收是不同状态。当前实现与本次验证结果见 **[项目状态](docs/project-status.md)**。

## 从哪里开始

| 需要了解的内容 | 入口 |
| --- | --- |
| 当前实现、验证结果、待办与限制 | [项目状态](docs/project-status.md) |
| 接手开发或让 Claude / Codex 理解仓库 | [当前交接说明](AGENT_HANDOFF.md) |
| 功能流程、环境变量、开发命令 | [应用说明](web/README.md) |
| 产品定位与边界 | [产品说明](PRODUCT.md) |
| 当前界面设计方向 | [设计说明](DESIGN.md) |
| 首批用户试用与人工验收 | [试用检查](web/docs/pilot-readiness.md) |
| PostgreSQL 与 Render staging | [部署说明](web/docs/deployment.md)、[staging 操作手册](web/docs/cloud-staging-runbook.md) |
| 正式发布前检查 | [发布清单](web/docs/release-checklist.md) |

`docs/superpowers/` 和带日期的旧交接文件保留了历史需求、设计、计划及验收记录；其中“待实现”等措辞只代表记录当时的状态。当前状态以代码和上表的项目状态页为准。

## 使用流程

1. 注册或登录；封闭试用环境通过邀请码注册。
2. 在 `/library` 填写个人信息，手动添加经历、粘贴文本或导入简历文件，确认提取草稿后保存。
3. 在 `/match` 粘贴 JD，查看关键词/技能匹配理由，自己选择要使用的经历。
4. 在 `/rewrite/[id]` 审核逐段改写，确认、编辑或拒绝建议，核实待确认内容。
5. 进入 `/resume/[id]` 编辑简历、调整模块及模板、预览版面，再通过浏览器打印对话框保存 PDF。

匹配环节采用确定性规则，不调用 LLM；导入、JD 解析和改写使用额度。已保存简历保留内容快照，后续修改信息库不会静默覆盖简历。

## 本地启动

要求 Node.js **20.9 或更高版本**、pnpm，以及可在终端调用的 `sqlite3`。应用依赖由 [`web/pnpm-lock.yaml`](web/pnpm-lock.yaml) 锁定。以下步骤用于全新克隆、全新本地 SQLite 数据库：

```bash
git clone https://github.com/xinanli2001-cell/resumeai-mvp.git
cd resumeai-mvp/web
pnpm install --frozen-lockfile
test -f .env || cp .env.example .env
pnpm db:generate
pnpm db:migrate --name plan9_invitation_codes
pnpm db:seed
pnpm dev
```

打开 <http://localhost:3000>。保留示例中的 `LLM_PROVIDER="mock"` 可体验本地流程，无需模型密钥；这不能验证真实 AI 输出质量。生产环境显式选择 OpenAI 或 DeepSeek 后，缺少对应密钥会报错。真实模型配置见[应用说明](web/README.md#llm-provider)。

本地演示账号由 seed 创建：`admin@example.com` / `ChangeMe123!`，`student@example.com` / `Student123!`。它们只供开发演示；seed 还会更新管理员密码。部署到共享环境前必须处理演示账号并配置独立凭证，见[发布清单](web/docs/release-checklist.md)。

已有 `.env` 和数据库时，先备份并检查迁移历史，按实际缺失的迁移升级；不要删除数据库，也不要把上述全新库初始化步骤当作任意版本升级方案。

## 开发与验证

在 `web/` 执行：

```bash
pnpm validate:render
pnpm test
pnpm typecheck
NODE_ENV=production pnpm build
```

`pnpm test` 使用独立的 `prisma/resumeai.test.db`，会重置该测试库。构建时显式设置 `NODE_ENV=production`，避免终端遗留的 development/test 值影响构建。构建使用 Google 字体，首次运行可能需要网络访问。

**E2E 只能在一次性检出或副本中运行：** 当前 Playwright 配置会删除并重建 `prisma/dev.db`。不要在保存了个人数据的工作目录执行下面的命令；测试服务应保持 mock provider。

```bash
E2E_PORT=3100 E2E_INVITE_PORT=3101 pnpm test:e2e
```

E2E 需要可用的 Playwright Chromium。当前版本的实际检查结果及未执行项记录在[项目状态](docs/project-status.md)，旧验收记录不能替代本次验证。

## 仓库结构

```text
README.md                 项目入口
AGENT_HANDOFF.md           当前接手说明
PRODUCT.md / DESIGN.md    产品与设计说明
docs/project-status.md    当前代码、验证与待办
docs/verification/        按日期保存的验证记录
docs/superpowers/         历史需求、设计、计划和验收资料
web/src/app/              页面与 API 路由
web/src/lib/              认证、信息库、LLM、匹配、改写、简历等服务
web/prisma/               数据模型、SQLite 迁移、seed
web/tests/                单元与端到端测试
web/scripts/              迁移、备份、配置检查和 smoke 工具
web/docs/                 部署、试用和发布指南
render.yaml               Render staging Blueprint
```

技术栈：Next.js 16、React 19、TypeScript、Tailwind CSS 4、Prisma 6；本地使用 SQLite，staging 支持生成 PostgreSQL schema。具体版本以 [`web/package.json`](web/package.json) 和锁文件为准。

Render Blueprint 描述单实例 staging 配置。现有迁移历史来自 SQLite；长期生产部署仍需建立 PostgreSQL 迁移历史、备份恢复流程并完成发布检查。`db:push:prod` 带有 `--accept-data-loss`，仅适用于可丢弃的 staging 数据，不能当作生产迁移方案。

当前范围不包括支付订阅、模板市场、上传 Word/PDF 模板解析、服务端一键生成 PDF、求职信或面试材料生成。上传个人简历提取素材已经有实现，与上传模板解析是两项不同功能。
