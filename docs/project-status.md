# ResumeAI 项目状态

2026-12-06 更新。Render 已改用 PostgreSQL 版本迁移和独立账号初始化。存活检查为 `/api/health`，部署就绪检查为 `/api/ready`。旧库接入和恢复步骤见[部署指南](../web/docs/deployment.md)。

**当前判断：应用已有 MVP 实现，仍需按目标环境完成验证和发布验收。** 本页分别记录源码事实、这次自动化检查和待确认事项，不把历史“通过”结果直接沿用为当前结论。

## 2026-12-06 内测范围

免费内测只允许凭邀请码注册，使用模拟模型。请用虚构资料测试流程。需要真实模型的文件解析暂不可用。免费数据库会到期，不能长期保存简历。

本轮基于 `92dc2aa` 修复浏览器测试，覆盖开放注册和邀请码内测两种模式。已登录页面会标明模拟模型，导入面板按当前模型显示可用文件类型。真实模型质量仍需单独验证，暂不建议公开上线。

本轮在独立副本执行 `pnpm test`（143 项通过）、`pnpm test:e2e`（14 项通过）、`pnpm typecheck`、`pnpm lint`（4 条既有警告）和生产构建。浏览器覆盖注册、导入、改写确认、编辑保存、模板和 PDF 导出。另在本机 PostgreSQL 18 验证了迁移、管理员登录、单次邀请码和备份恢复。模型接口测试使用预设响应，未调用付费服务。

## 已有实现

下表的“已有”表示已核对源代码；不表示每项功能均完成真实模型、人工或线上验证。

| 能力 | 当前实现与边界 | 源码入口 |
| --- | --- | --- |
| 账号与用户隔离 | 注册、登录、会话、管理员权限；支持开放或邀请码注册 | [认证](../web/src/lib/auth/)、[认证 API](../web/src/app/api/auth/) |
| 个人信息与经历库 | 个人资料；教育、项目、实习、工作、技能共享经历表；导入草稿有结构字段，但手动表单和卡片仍使用原始描述/量化结果，三模块尚未统一 | [资料服务](../web/src/lib/profile/profile-service.ts)、[经历服务](../web/src/lib/experience/experience-service.ts)、[信息库 UI](../web/src/app/%28app%29/library/library-client.tsx) |
| 文本及简历文件导入 | 接受 PDF、DOC、DOCX、TXT、JPEG、PNG、WEBP，文件默认上限 15 MiB，文本请求上限 20,000 bytes；TXT 与可提取的 DOCX 走文本路径，其他文件输入目前需 OpenAI；草稿需确认后保存 | [导入 API](../web/src/app/api/import/route.ts)、[导入服务](../web/src/lib/import/import-service.ts)、[OpenAI provider](../web/src/lib/llm/openai.ts) |
| JD 解析与经历匹配 | LLM 解析 JD；关键词/技能匹配采用确定性规则，不调用 LLM、不扣匹配额度 | [JD 服务](../web/src/lib/jd/jd-service.ts)、[匹配服务](../web/src/lib/match/match-service.ts) |
| 改写与人工决策 | 逐段改写、待确认内容、接受/编辑/拒绝；导入、JD 解析及改写计入额度 | [改写服务](../web/src/lib/rewrite/rewrite-service.ts)、[额度服务](../web/src/lib/quota/quota-service.ts) |
| 简历编辑与模板 | 从确认结果创建快照；模块编辑、经历添加、模板及版面检查；版面提示基于字符/条目估算，不是浏览器实测分页 | [简历服务](../web/src/lib/resume/resume-service.ts)、[模板服务](../web/src/lib/template/template-service.ts)、[版面检查](../web/src/lib/resume/fit-advisor.ts) |
| PDF 导出 | 已保存简历通过独立打印页和浏览器“保存为 PDF”导出；没有服务端一键生成 PDF | [文档组件](../web/src/components/resume/resume-document.tsx)、[打印样式](../web/src/app/%28print%29/print.css)、[PDF E2E](../web/tests/e2e/pdf-export.spec.ts) |
| 邀请码和后台 | 创建、停用/恢复、兑换、额度增加及兑换记录；普通用户额度与管理员权限 | [邀请码服务](../web/src/lib/invitations/service.ts)、[邀请码 API](../web/src/app/api/invitations/) |
| 隐私与部署辅助 | 账号/数据删除、脱敏日志、安全头、进程内限流、数据库健康检查、staging 配置 | [隐私服务](../web/src/lib/privacy/privacy-service.ts)、[配置](../web/src/lib/config/env.ts)、[Blueprint](../render.yaml) |
| 中文界面与主题 | 主要界面使用中文，有“Folded Materials Desk”设计标识；仍有英文占位符、Undo/Redo 和导入文本标签残留，尚未全部中文化 | [界面根布局](../web/src/app/layout.tsx)、[设计说明](../DESIGN.md) |

## 2026-09-17 历史验证

检查在从 `8e3387c` 导出的临时副本中运行，使用 mock provider 和独立 SQLite 数据库。结果见 [2026-09-17 验证记录](verification/2026-09-17.md)。

| 检查 | 本次结果 |
| --- | --- |
| Render Blueprint 校验 | 通过，exit 0 |
| 单元测试 | 主代理独立复核通过：31 个测试文件、115 个测试，exit 0 |
| TypeScript 类型检查 | 通过，exit 0 |
| 生产环境构建 | `NODE_ENV=production` 下通过，exit 0；29/29 静态页生成完成 |
| 全新 SQLite 初始化与 seed | 通过，均为 exit 0；仅测试临时数据库 |
| E2E、真实模型、线上 smoke、人工验收 | 本轮未执行，不能宣称全部发布验收完成 |

验证过程中曾使用 development 环境构建失败，另有两次单测重跑长时间等待后中止；这些尝试保留在验证记录中。正确构建环境及主代理独立单测复核均已通过，但没有据此宣称所有环境和重复运行都已验证。

## 待完成或待确认

| 事项 | 状态与下一步 |
| --- | --- |
| 经历三模块统一 | 尚未完成。`library-client.tsx` 手动保存仍传 `structuredFields: {}`，卡片直接显示 `rawText`；导入会写结构字段，但生成的文本仍含 `Responsibility:` / `Achievement:`。需要统一新增、编辑、导入和卡片展示，并保留旧数据兼容；不能把 7 月的设计文档当作已落地证据。 |
| 全站中文化 | 尚未完成。源码仍有 JD/导入英文占位符及可见 `Undo` / `Redo` 文案，需要逐页清理并做浏览器验收。 |
| 真实 AI 质量 | [评估脚本](../web/docs/real-ai-quality-pilot.md)支持 OpenAI 和 DeepSeek。离线测试只能验证请求与结果处理。真实输出仍需预算和人工核对。 |
| 线上 staging 状态 | 以实际部署提交、数据库就绪检查和线上 smoke 结果为准。免费数据库会过期。 |
| 人工用户体验验收 | 真实文件类型、中文文案、375px 布局、分页和系统打印对话框仍需人工检查；mock E2E 不能覆盖真实模型及全部视觉情形。 |
| PostgreSQL 生产迁移 | 本地已验证新库、重复部署、备份恢复和旧库登记。Render 内测库已应用基线迁移并通过重启检查。 |
| 持久数据与账号 | 共享环境不再自动创建演示账号或重置管理员密码。内测数据库会到期。手动快照只覆盖导出时的数据，正式上线前仍需持久数据库和定期备份。 |
| 扩容 | LLM 限流使用进程内存；多实例部署前需共享限流存储。 |
| 测试隔离 | Playwright 分别重建 `prisma/e2e.test.db` 和 `prisma/invite-e2e.test.db`，使用模拟模型。请勿在这两个测试库中存放个人资料。本次核对了运行前后的开发库文件校验值。 |

上述事项中既有源码限制，也有缺少当前验证的项目；“待确认”不表示功能必然损坏。正式发布前按 [发布清单](../web/docs/release-checklist.md)逐项留下新证据。

## 当前范围之外

不做简历评分；支付订阅、模板市场、上传 Word/PDF 模板解析、服务端 PDF 生成、求职信和面试材料生成尚未纳入当前 MVP。个人简历文件导入已有实现，不应与模板上传解析混淆。

## 文档维护规则

- 根 [README](../README.md) 负责项目入口，[AGENT_HANDOFF](../AGENT_HANDOFF.md) 负责当前交接，本页负责状态。
- `docs/superpowers/` 与带日期的 handoff 是历史记录；旧的“尚未实现”“待开始”和测试数字均不得脱离日期解释。
- 功能、命令或测试结果发生变化时，同时更新相关指南及本页；写明日期、代码基线、执行命令和未覆盖范围。
- 本次纳入根目录产品与设计说明；压缩包、临时视觉预览、脑暴目录及本地秘密不属于发布说明。
