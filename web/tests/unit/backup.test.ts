import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";

let cwd: string;
beforeEach(() => {
  cwd = mkdtempSync(path.join(os.tmpdir(), "resumeai-backup-"));
});
afterEach(() => rmSync(cwd, { recursive: true, force: true }));

function backup(url: string) {
  return spawnSync(path.resolve("node_modules/.bin/tsx"), [path.resolve("scripts/backup.ts")], {
    cwd,
    env: { ...process.env, PATH: cwd + path.delimiter + process.env.PATH, DATABASE_URL: url, BACKUP_TIMESTAMP: "123" },
    encoding: "utf8",
  });
}

it("backs up the selected SQLite file privately and preserves existing snapshots", () => {
  writeFileSync(path.join(cwd, ".env"), "DATABASE_URL=file:wrong.db");
  const source = path.join(cwd, "example.db");
  execFileSync("sqlite3", [source, "CREATE TABLE sample(value TEXT); INSERT INTO sample VALUES ('kept');"]);
  expect(backup("file:" + source).status).toBe(0);
  const dump = path.join(cwd, "backups/resumeai-sqlite-123.db");
  expect(statSync(dump).mode & 0o777).toBe(0o600);
  expect(backup("file:" + source).stderr).toContain("already exists");
  expect(execFileSync("sqlite3", [dump, "SELECT value FROM sample"], { encoding: "utf8" }).trim()).toBe("kept");
});

it("keeps the password out of pg_dump arguments and removes Prisma-only parameters", () => {
  writeFileSync(path.join(cwd, "pg_dump"), `#!/bin/sh
test "$PGPASSWORD" = 'test@password' || exit 1
printf '%s\\n' "$@" > snapshot
`, { mode: 0o700 });
  const result = backup("postgresql://user:test%40password@example.test/db?schema=public&sslmode=require");
  expect(result.status).toBe(0);
  const args = readFileSync(path.join(cwd, "backups/resumeai-postgres-123.dump"), "utf8");
  expect(args).toContain("--format=custom");
  expect(args).toContain("--dbname=postgresql://user@example.test/db?sslmode=require");
  expect(args).not.toContain("password@");
});

it("discards incomplete dumps and suppresses potentially sensitive tool errors", () => {
  writeFileSync(path.join(cwd, "pg_dump"), "#!/bin/sh\necho partial > snapshot\necho private >&2\nexit 17\n", { mode: 0o700 });
  const result = backup("postgresql://user@example.test/db");
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("pg_dump failed");
  expect(result.stderr).not.toContain("private");
  expect(existsSync(path.join(cwd, "backups/resumeai-postgres-123.dump"))).toBe(false);
});
