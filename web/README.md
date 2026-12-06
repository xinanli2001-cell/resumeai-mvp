# ResumeAI MVP

[根目录 README](../README.md) · [项目现状](../docs/project-status.md)

Plan 1 builds the SaaS foundation for the AI resume rewriting product: auth, user-isolated personal information library, quota tracking, and a minimal admin dashboard.

Plan 2 adds the AI middle loop: free-text import, structured experience confirmation, JD parsing, deterministic experience matching, and per-experience STAR rewrite confirmation.

Plan 3 adds resume creation from confirmed rewrite sessions, an editable resume workspace, system templates, in-platform template customization, and user-owned "my templates".

Plan 4 adds production hardening: fail-fast config validation, security headers, LLM route rate limits and input limits, privacy deletion, redaction-safe logging, health checks, PostgreSQL deployment documentation, backups, and a release checklist.

Plan 5 adds browser print-to-PDF export: the editor can open a chrome-free `/resume/[id]/print` route that renders the saved resume with the same document renderer and triggers the system print dialog.

Plan 6 adds editor V1 pilot readiness: users can add saved library experiences into an existing resume, manage custom sections/items, see live page-fit guidance, and follow `docs/pilot-readiness.md` for first-user testing.

Plan 7 adds cloud staging deployment readiness: generated PostgreSQL Prisma schema commands, production migration scripts, a staging smoke test, and `docs/cloud-staging-runbook.md` for the first managed PostgreSQL deployment.

Plan 8 adds Render staging configuration: a root `render.yaml` Blueprint, a staging environment template, local Blueprint validation, and Render-specific runbook steps.

This app intentionally does not include resume scoring. Server-side one-click PDF generation remains a future enhancement; the current PDF path uses the browser's built-in "save as PDF" flow without adding runtime PDF dependencies.

## Local Setup

Run these commands from the `web/` directory. The local workflow requires Node.js >=20.9, pnpm, and the `sqlite3` command-line tool.

Copy `.env.example` to `.env` only when `.env` does not already exist; do not overwrite an existing `.env`. For a new local database, apply the committed invitation-code migration as follows:

```bash
test -e .env || cp .env.example .env
# Set SESSION_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD privately in .env.
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:migrate --name plan9_invitation_codes
pnpm db:seed
pnpm dev
```

If `prisma/dev.db` already contains data, back it up first with `pnpm db:backup`, then upgrade it through the committed migration history. Do not delete and blindly reinitialize an existing database.

Open `http://localhost:3000`.

## Seed Accounts

Supply your own administrator email and strong password. The seed preserves existing administrator credentials and refuses to promote an existing regular user. Demo data requires explicit local opt-in. Historical demo passwords are blocked and old sessions expire on upgrade.

Admins have unlimited usage semantics in the quota service and can access `/admin`.

## LLM Provider

`.env.example` includes safe defaults:

```dotenv
LLM_PROVIDER="mock"
DEEPSEEK_API_KEY=""
DEEPSEEK_BASE_URL="https://api.deepseek.com"
DEEPSEEK_MODEL="deepseek-chat"
OPENAI_API_KEY=""
OPENAI_BASE_URL="https://api.openai.com/v1"
OPENAI_MODEL="gpt-5.6"
```

The app uses:

- DeepSeek only when `LLM_PROVIDER="deepseek"` and `DEEPSEEK_API_KEY` is non-empty.
- OpenAI only when `LLM_PROVIDER="openai"` and `OPENAI_API_KEY` is non-empty.
- `LLM_PROVIDER="mock"` selects the deterministic mock provider. In local development, selecting DeepSeek/OpenAI without a matching key also falls back to mock. In production, environment validation rejects the selected real provider's missing key before fallback can occur.

Uploaded resume parsing uses a hybrid path. TXT uploads are decoded locally and passed to the text provider. DOCX uploads first run local `word/document.xml` extraction and use the text path when the extracted text is usable. If local DOCX extraction fails or is too sparse, the app falls back to provider file input. PDF, DOC, image, and fallback DOCX input currently require OpenAI with a key: the adapter sends documents as `input_file` and images as `input_image` to the Responses API. These code paths do not by themselves prove that every real document is parsed correctly. Uploaded output becomes an editable draft only; users must confirm each experience before it is saved.

Accepted files are PDF, DOC, DOCX, TXT, JPEG, PNG, and WEBP, subject to the API MIME-type whitelist. `MAX_RESUME_FILE_BYTES` defaults to 15 MiB; text requests use the separate `MAX_TEXT_BYTES` limit of 20,000 bytes.

## Plan 2 Flow

- `/library`: upload a resume file or paste free text, run AI breakdown, edit the draft, then confirm before it is saved.
- `/match`: paste a JD, parse requirements/skills/keywords/language, review explainable deterministic recommendations, and manually add or remove experiences.
- `/rewrite/[id]`: review each selected experience block with original snapshot, AI rewrite, match reason, pending claims, and confirm / edit / reject decisions.
- After at least one block is accepted or edited, `进入简历编辑` creates a resume snapshot and opens `/resume/[id]`.

## Plan 3 Resume Editing

- `/resumes`: lists the current user's saved resume versions.
- `/resume/[id]`: left side shows the personal library as read-only reference; right side edits and previews the resume snapshot.
- When a resume is created from a rewrite session, its initial content comes only from confirmed rewrite blocks: `ACCEPTED` uses `rewrittenText`, `EDITED` uses `userEditedText`. The editor can subsequently add saved library experiences and user-written sections.
- Resume content is a snapshot. Later edits to the personal library or source rewrite session do not rewrite an already saved resume.
- Users can reorder sections, show or hide sections, inline edit section titles and item text, switch templates, customize presentation settings, and save the current presentation as "my template".
- Templates are presentation-only. Switching or customizing a template changes preview styling and `templateId`, not `contentSnapshot`.
- Two system templates are seeded: `中文紧凑` and `English Classic`.
- PDF export remains out of scope for Plan 3.

## Plan 4 Hardening

- `src/lib/config/env.ts` validates deployment configuration and fails fast for weak production secrets.
- `middleware.ts` sets security headers; production responses include HSTS.
- `/api/import`, `/api/jd`, and `/api/rewrite` use per-user in-memory rate limits before quota checks.
- `/settings` lets users delete their own data or注销账号; deletion routes never accept body-supplied user ids.
- `/api/health` reports process liveness. `/api/ready` checks configuration and database access.
- Logs should go through `src/lib/logging/logger.ts`, which redacts password, token, cookie, authorization, and API-key fields.
- Deployment, PostgreSQL migration, backup, and restore guidance lives in `docs/deployment.md`.
- Release gates live in `docs/release-checklist.md`.

## Plan 5 PDF Export

- `/resume/[id]` has a `导出 PDF` action that saves the current resume snapshot and opens `/resume/[id]/print`.
- `/resume/[id]/print` is outside the app chrome, requires the same authenticated user ownership, renders with `ResumeDocument`, and starts the browser print dialog.
- The print route uses A4 print CSS and can be exported through the system "保存为 PDF" option.
- Automated e2e coverage generates a PDF with Playwright `page.pdf()` and validates the file signature.

## Plan 6 Editor V1 Pilot Readiness

- `/resume/[id]` lets users add saved library experiences into the current resume snapshot without changing the library source data.
- Users can add custom sections, add/delete items, and remove modules from the current resume version.
- A live `版面检查` panel gives one-page fit guidance before PDF export.
- First-user pilot steps and feedback prompts live in `docs/pilot-readiness.md`.

## Plan 7 Cloud Staging Deployment

- Local development stays on SQLite; staging/production use `pnpm db:generate:prod` to generate `prisma/postgres/schema.prisma`.
- Managed PostgreSQL migrations run through `pnpm db:migrate:prod`.
- First cloud staging rollout steps, required environment variables, backup/rollback notes, and manual pilot smoke live in `docs/cloud-staging-runbook.md`.
- After deployment, run `STAGING_BASE_URL="https://YOUR_STAGING_HOST" pnpm smoke:staging`.

## Plan 8 Render Staging Config

- `render.yaml` defines one free Render Node web service and one free Render PostgreSQL database for staging deployment trials.
- `web/.env.staging.example` lists the staging environment variables without committing secrets.
- `pnpm validate:render` validates the Blueprint before pushing Render configuration changes.
- Render starts with `pnpm db:migrate:prod && pnpm start`. Follow the deployment guide before connecting a legacy database. Initialize accounts separately.
- Render-specific deploy, smoke, backup, and rollback steps live in `docs/cloud-staging-runbook.md`.

Quota usage is recorded as:

- `import`: 1 credit per successful text or resume-file breakdown.
- `jd_parse`: 1 credit per JD parse.
- `rewrite`: 1 credit per selected experience block.

Matching does not call the LLM and does not consume quota. Failed actions are logged without increasing `quotaUsed`; successful actions consume the corresponding units for ordinary users. Admin users are not quota-limited.

## Checks

```bash
pnpm validate:render
pnpm test
pnpm typecheck
NODE_ENV=production pnpm build
```

Set `NODE_ENV=production` for the build even if the current terminal exports a development/test value. Unit tests reset the dedicated `prisma/resumeai.test.db`.

**Run E2E only in a disposable checkout or dedicated worktree.** The configuration starts a local Next dev server and deletes `prisma/dev.db` before rebuilding the database. It is not safe in a working directory whose local database must be preserved. The suite seeds accounts, registers users, verifies the Plan 1 library/admin flow, runs the Plan 2 mock AI import-to-rewrite smoke flow, runs the Plan 3 rewrite-to-resume editor persistence flow, runs the Plan 4 hardening smoke flow, generates a Plan 5 PDF export artifact, and covers the Plan 6 editor V1 library-add/custom-section flow.

Use two available ports in that disposable checkout:

```bash
E2E_PORT=3100 E2E_INVITE_PORT=3101 pnpm test:e2e
```

## Notes

- Local database: `prisma/dev.db`, ignored by git.
- Migration SQL: `prisma/migrations/*/migration.sql`.
- Local backups: `backups/`, ignored by git. Run `pnpm db:backup`.
- The custom `db:migrate` script wraps Prisma diff output for SQLite because the local Prisma schema engine reports an empty schema-engine error while the generated SQL applies cleanly with sqlite3.
- Production uses PostgreSQL through `pnpm db:generate:prod` and `pnpm db:migrate:prod`; do not use `scripts/sqlite-migrate.ts` in production.
