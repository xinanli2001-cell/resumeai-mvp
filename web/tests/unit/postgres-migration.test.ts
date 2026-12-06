import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";

const postgresDir = path.resolve("prisma", "postgres");
const baselinePath = path.join(
  postgresDir,
  "migrations",
  "00000000000000_baseline",
  "migration.sql",
);

describe("PostgreSQL migration baseline", () => {
  it("keeps the production schema and migration history together", () => {
    const migration = readFileSync(baselinePath, "utf8");
    const migrationLock = readFileSync(
      path.join(postgresDir, "migrations", "migration_lock.toml"),
      "utf8",
    );

    expect(migrationLock).toContain('provider = "postgresql"');
    expect(migration).toContain('CREATE TYPE "UserRole" AS ENUM');
    expect(migration).toContain('CREATE TABLE "InvitationCode"');
    expect(migration).toContain('CREATE TABLE "Resume"');
  });

  it("deploys the committed PostgreSQL migrations without using SQLite history", () => {
    expect(packageJson.scripts["db:generate:prod"]).toContain(
      "prisma generate --schema prisma/postgres/schema.prisma",
    );
    expect(packageJson.scripts["db:migrate:prod"]).toContain(
      "prisma migrate deploy --schema prisma/postgres/schema.prisma",
    );
    expect(packageJson.scripts["db:migrate:prod"]).not.toContain("db:push");
    expect("db:push:prod" in packageJson.scripts).toBe(false);
  });
});
