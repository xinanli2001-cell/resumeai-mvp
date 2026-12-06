import { defineConfig, devices } from "@playwright/test";

// Playwright workers also use Prisma directly when preparing invitation codes.
const databaseFile = "invite-e2e.test.db";
process.env.DATABASE_URL = `file:./${databaseFile}`;

const e2ePort = Number(process.env.E2E_INVITE_PORT ?? 3001);
const baseURL = `http://localhost:${e2ePort}`;

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: ["**/invitation-invite-only.spec.ts"],
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  webServer: {
    command: `rm -f prisma/${databaseFile} prisma/${databaseFile}-journal prisma/${databaseFile}-wal prisma/${databaseFile}-shm && pnpm db:migrate --name plan3_editor_templates && pnpm db:seed && pnpm exec next dev -p ${e2ePort}`,
    env: {
      NODE_ENV: "development",
      APP_ENV: "local",
      DATABASE_URL: process.env.DATABASE_URL,
      SESSION_SECRET: "e2e-local-session-secret-at-least-32-chars",
      LLM_PROVIDER: "mock",
      DEEPSEEK_API_KEY: "",
      REGISTRATION_MODE: "invite_only",
      SEED_DEMO: "true",
      ADMIN_EMAIL: "e2e-admin@example.com",
      ADMIN_PASSWORD: "E2E-admin-password!",
      DEMO_USER_EMAIL: "e2e-student@example.com",
      DEMO_USER_PASSWORD: "E2E-student-password!",
    },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [{ name: "chromium-invite-only", use: { ...devices["Desktop Chrome"] } }],
});
