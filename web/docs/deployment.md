# Deploying ResumeAI

Run the commands from `web/`. Local development uses SQLite. Shared deployments use PostgreSQL and a separate migration history. For Render, also follow the [staging runbook](cloud-staging-runbook.md).

## Prepare the service

Use a private environment for secrets. Set `NODE_ENV=production`, `APP_ENV=production` (or `staging`), `REGISTRATION_MODE=invite_only`, `DATABASE_URL`, a new random `SESSION_SECRET` (for example, generate it with `openssl rand -base64 48`) and `LLM_PROVIDER=mock` for the free staging trial. Mock responses only exercise the workflow. File inputs requiring OpenAI are unavailable. Enable a real provider only with an approved budget, a valid private key and a supported model. See [.env.staging.example](../.env.staging.example). Rotate any previously shared credentials. Changing the session secret signs users out.

```bash
pnpm install --frozen-lockfile --prod=false
pnpm db:generate:prod
pnpm build
```

The generated `prisma/postgres/schema.prisma` uses the same models as the SQLite source. Commit reviewed PostgreSQL migrations under `prisma/postgres/migrations/` whenever models change. SQLite migrations remain under `prisma/migrations/`.

## Back up before upgrading

For an upgrade, pause writes and take a provider snapshot if available. From `web/`, run `pnpm db:backup` on a trusted machine. An exported `DATABASE_URL` takes precedence over `.env`. Check which database you selected before running the command.

- SQLite uses the online backup API through `sqlite3`. To test recovery, open the copy separately and run `PRAGMA integrity_check`.
- PostgreSQL needs a compatible `pg_dump` on PATH. The command exports the whole database in custom format, including migration history. The Prisma `schema` parameter does not narrow the backup. Use TLS with certificate verification for external connections.
- The command writes a private file under `backups/` and refuses to overwrite an existing snapshot. Move a copy to protected storage outside the repository. Dumps contain account and resume data. File permissions alone do not encrypt them.

For PostgreSQL, verify recovery in a separate empty database. Supply the restore password via libpq or a private `.pgpass` file. Keep credentials and Prisma-specific parameters out of `PG_RESTORE_TEST_URL`.

```bash
export BACKUP_TIMESTAMP="$(date +%Y%m%d%H%M%S)"
pnpm db:backup &&
  pg_restore --exit-on-error --no-owner --no-acl --dbname="$PG_RESTORE_TEST_URL" \
    "backups/resumeai-postgres-${BACKUP_TIMESTAMP}.dump"
```

Check migration history and representative account, template, resume and invitation counts in the restored copy. A manual snapshot only covers data present at export time. Arrange recurring backups and a persistent database before accepting important user data.

## Choose the migration path

**Empty PostgreSQL database or a database already managed by these migrations.** Run `pnpm db:migrate:prod`. Render runs this before starting the server.

**Existing database created with Prisma db push.** Rehearse on the restored copy first. Inspect the database name, schema and any existing `_prisma_migrations` records. Stop if it already has unrelated or failed migration history. For the initial release, whose only PostgreSQL migration is `00000000000000_baseline`, compare the live schema with the generated baseline models.

```bash
pnpm exec prisma migrate diff \
  --from-schema-datasource prisma/postgres/schema.prisma \
  --to-schema-datamodel prisma/postgres/schema.prisma --exit-code
```

Proceed only on exit 0 and after checking any custom objects Prisma cannot compare. Exit 2 means schema differences. Review a separate reconciliation migration before proceeding. Once later migrations exist, compare against a database containing only the baseline. Never mark an unmatched schema as applied.

For a verified match, record the baseline once on that database, then deploy pending migrations. Repeat the checks before applying to the actual target.

```bash
pnpm exec prisma migrate resolve --applied 00000000000000_baseline --schema prisma/postgres/schema.prisma
pnpm db:migrate:prod
pnpm exec prisma migrate status --schema prisma/postgres/schema.prisma
```

If the old database is missing, check provider recovery options and backups before deciding whether to start empty. Creating a replacement database cannot recover prior records.

## Initialize accounts separately

For first setup, use a trusted shell with the PostgreSQL client generated above and the intended database URL. Supply a real `ADMIN_EMAIL` and a unique strong `ADMIN_PASSWORD` through the environment for this step only. Keep demo seeding disabled. Run `pnpm db:seed` to initialize the administrator and system templates, then remove the bootstrap credentials from the environment. Verify administrator access before issuing codes. An existing administrator retains their password. Resolve any email collision with a regular user explicitly.

For an upgrade, inventory historical demo and administrator accounts. Retire exposed credentials, rotate the session secret, and verify that old sessions and demo credentials fail. Preserve user data. Remove obsolete bootstrap variables from the service dashboard as well.

## Start and verify

```bash
pnpm start
# In a separate shell
STAGING_BASE_URL="https://YOUR_HOST" pnpm smoke:staging
```

`/api/health` checks process liveness. `/api/ready` validates runtime configuration and reads the user table, returning HTTP 503 on failure. Neither calls the model. Test the actual provider separately. Keep one instance while rate limiting uses process memory.

If startup fails, inspect migration status and logs before retrying. Roll back only to a compatible build with a safe start command. For data recovery, restore to a separate database, verify it, then switch the service connection. Retain the original until recovery is confirmed.
