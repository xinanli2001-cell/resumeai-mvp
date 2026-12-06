import { execFileSync } from "node:child_process";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db } from "../../src/lib/db";
import { hashPassword, verifyPassword } from "../../src/lib/auth/password";

const seedEnvironment: Record<string, string> = {
  DATABASE_URL: "file:./resumeai.test.db",
  NODE_ENV: "test",
  APP_ENV: "local",
  LLM_PROVIDER: "mock",
  SEED_DEMO: "false",
};

function runSeed(overrides: Record<string, string | undefined> = {}) {
  const env: NodeJS.ProcessEnv = { ...process.env, ...seedEnvironment, ...overrides };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete env[key];
  }

  return execFileSync("pnpm", ["exec", "tsx", "prisma/seed.ts"], {
    cwd: process.cwd(),
    env,
    encoding: "utf8",
    stdio: "pipe",
  });
}

describe("database seed safety", () => {
  beforeEach(async () => {
    await db.template.deleteMany();
    await db.invitationRedemption.deleteMany();
    await db.invitationCode.deleteMany();
    await db.experience.deleteMany();
    await db.profile.deleteMany();
    await db.user.deleteMany();
  });

  afterEach(async () => {
    await db.template.deleteMany();
    await db.profile.deleteMany();
    await db.user.deleteMany();
  });

  it("requires explicit administrator credentials", () => {
    expect(() => runSeed({ ADMIN_EMAIL: "", ADMIN_PASSWORD: "" })).toThrow(
      "ADMIN_EMAIL is required for database seeding",
    );
  });

  it("creates only the configured administrator by default", async () => {
    runSeed({ ADMIN_EMAIL: "operator@example.com", ADMIN_PASSWORD: "A-strong-admin-password!" });

    await expect(db.user.findUnique({ where: { email: "operator@example.com" } })).resolves.toMatchObject({
      role: "ADMIN",
    });
    await expect(db.user.findUnique({ where: { email: "student@example.com" } })).resolves.toBeNull();
  });

  it("does not change an existing account while seeding", async () => {
    const oldPasswordHash = await hashPassword("old-password!");
    const existing = await db.user.create({
      data: {
        email: "operator@example.com",
        passwordHash: oldPasswordHash,
        role: "USER",
        quotaLimit: 3,
      },
    });

    expect(() => runSeed({ ADMIN_EMAIL: existing.email, ADMIN_PASSWORD: "new-password!" })).toThrow(
      "Refusing to change role for operator@example.com",
    );

    const user = await db.user.findUniqueOrThrow({ where: { id: existing.id } });
    expect(user.role).toBe("USER");
    expect(user.quotaLimit).toBe(3);
    await expect(verifyPassword("old-password!", user.passwordHash)).resolves.toBe(true);
    await expect(verifyPassword("new-password!", user.passwordHash)).resolves.toBe(false);
  });

  it("does not reset an existing administrator", async () => {
    const oldPasswordHash = await hashPassword("old-admin-password!");
    const existing = await db.user.create({
      data: {
        email: "operator@example.com",
        passwordHash: oldPasswordHash,
        role: "ADMIN",
        quotaLimit: 41,
      },
    });

    runSeed({ ADMIN_EMAIL: existing.email, ADMIN_PASSWORD: "new-admin-password!" });

    const user = await db.user.findUniqueOrThrow({ where: { id: existing.id } });
    expect(user.role).toBe("ADMIN");
    expect(user.quotaLimit).toBe(41);
    await expect(verifyPassword("old-admin-password!", user.passwordHash)).resolves.toBe(true);
    await expect(verifyPassword("new-admin-password!", user.passwordHash)).resolves.toBe(false);
  });

  it("creates demo accounts only after explicit local opt-in", async () => {
    runSeed({
      ADMIN_EMAIL: "e2e-admin@example.com",
      ADMIN_PASSWORD: "E2E-admin-password!",
      SEED_DEMO: "true",
      DEMO_USER_EMAIL: "e2e-student@example.com",
      DEMO_USER_PASSWORD: "E2E-student-password!",
    });

    await expect(db.user.findUnique({ where: { email: "e2e-admin@example.com" } })).resolves.toBeTruthy();
    await expect(db.user.findUnique({ where: { email: "e2e-student@example.com" } })).resolves.toBeTruthy();
  });

  it("never creates demo accounts in a shared environment", () => {
    expect(() =>
      runSeed({
        NODE_ENV: "production",
        APP_ENV: "staging",
        ADMIN_EMAIL: "operator@example.com",
        ADMIN_PASSWORD: "A-strong-admin-password!",
        SEED_DEMO: "true",
        DEMO_USER_EMAIL: "e2e-student@example.com",
        DEMO_USER_PASSWORD: "E2E-student-password!",
      }),
    ).toThrow("Demo account seeding requires local SQLite");
  });

  it("rejects the historical demo administrator email in a shared environment", () => {
    expect(() =>
      runSeed({
        NODE_ENV: "production",
        APP_ENV: "staging",
        ADMIN_EMAIL: "admin@example.com",
        ADMIN_PASSWORD: "A-strong-admin-password!",
      }),
    ).toThrow("ADMIN_EMAIL must not reuse a historical demo account");
  });
});
