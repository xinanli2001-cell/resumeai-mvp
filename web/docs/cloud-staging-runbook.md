# Render staging runbook

Use the [deployment guide](deployment.md) for migration, backup, account initialization and recovery commands. Run commands from `web/`.

## Before deploying

1. Check the service events, logs, linked Git branch and actual database in the Render dashboard. Pause automatic deployment while preparing an existing database. If the database expired, locate a backup before switching connections.
2. Confirm the target database and plan. The [free Render database](https://render.com/docs/free) expires and is suitable only for disposable trials. Use a persistent database and tested backups for real user data.
3. For an existing database, back up and rehearse the migration. A database previously created by `db push` needs the verified baseline procedure in the deployment guide before startup.
4. Run `pnpm validate:render`. Inspect the Blueprint changes, especially whether Render intends to create a new database. Check the actual service settings even if the repository contains a Blueprint.

## Service settings

- Root directory is `web`. Build with `pnpm install --frozen-lockfile --prod=false && pnpm db:generate:prod && pnpm build`.
- Start with `pnpm db:migrate:prod && pnpm start`. Remove any old dashboard override that runs schema push or account seeding.
- Set the health check path to `/api/ready`. Keep registration invite-only and one instance.
- Keep `LLM_PROVIDER=mock` for the free trial. Tell testers that AI output is simulated and to use synthetic data.
- Verify the database connection, model and private environment variables. Rotate the session secret on upgrade. Remove old administrator credentials from the long-running service.
- Initialize the administrator and templates separately as described in the deployment guide. If the service lacks shell access, use a trusted machine with the external database URL and the same release. The Blueprint blocks external database connections by default. For an external bootstrap or backup, temporarily allow only the trusted machine’s IP and remove it immediately afterward.

## Verify the deployment

Confirm the intended commit is live. Run the following command against its actual URL.

```bash
STAGING_BASE_URL="https://YOUR_STAGING_HOST" pnpm smoke:staging
```

The check covers liveness, readiness, security headers, the login page and the anonymous redirect. Check logs for startup errors and verify existing records survived. For rollback, follow the deployment guide. Avoid restarting an old build that still runs destructive schema sync or demo seeding.

## Manual Pilot Smoke

Run the tester path from `docs/pilot-readiness.md`:

1. With `REGISTRATION_MODE=invite_only`, confirm registration without a code is
   rejected, then register a new account with an active code.
2. Fill name, target role, and contact email.
3. Add at least two experiences to the personal library.
4. Paste a target JD in `/match`.
5. Generate rewrites and confirm at least one block.
6. Open the resume editor.
7. Add one additional library experience into the resume.
8. Add one custom section.
9. Check the live page-fit guidance.
10. Save and reload the resume.
11. Export through `导出 PDF` and choose "Save as PDF" in the browser print dialog.

## Invitation Operations

- Create the first labelled code in `/admin` with deliberate capacity, quota
  grant, and optional expiry, then distribute it through a trusted channel.
- Grant an existing customer extra quota by having them redeem a separate code
  in Settings; verify the new available quota after reload.
- Deactivate any compromised code in `/admin`. Deactivation blocks future use
  without deleting prior redemption records or reversing granted quota.
- Inspect recent redemption emails and timestamps in `/admin` before replacing
  a code or investigating unexpected usage.
- Treat codes as application entitlement tokens, never as secrets that expose
  the real LLM API key. Code redemption still obeys authentication, quota,
  request-size, and LLM rate-limit controls.
