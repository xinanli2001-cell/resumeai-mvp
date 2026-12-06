import { expect, test } from "@playwright/test";
import { db } from "../../src/lib/db";

test.afterAll(async () => {
  await db.$disconnect();
});

test("invite-only registration displays and enforces the required code", async ({ page }) => {
  const email = `invite-only-${Date.now()}@example.com`;

  await page.goto("/register");
  const invitationInput = page.getByLabel("邀请码");
  await expect(invitationInput).toHaveAttribute("required", "");
  await expect(page.getByText("当前为内测注册，需要有效邀请码才能创建账号。")).toBeVisible();

  await page.getByLabel("Email Address").fill(email);
  await page.getByLabel("Password").fill("Secret123!");
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(invitationInput).toBeFocused();
  await expect(page).toHaveURL(/\/register$/);

  await invitationInput.fill("NOT-A-REAL-CODE");
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page.getByText("邀请码无效或不可用")).toBeVisible();
  await expect(page).toHaveURL(/\/register$/);
});

test("a single-use invitation admits one user and rejects reuse", async ({ page, request }) => {
  const code = `PILOT-${Date.now()}`;
  await db.invitationCode.create({ data: { code, label: "Pilot", maxUses: 1, bonusQuota: 2 } });

  await page.goto("/register");
  await page.getByLabel("Email Address").fill(`first-${code}@example.com`);
  await page.getByLabel("Password").fill("Secret123!");
  await page.getByLabel("邀请码").fill(code);
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page).toHaveURL(/\/library$/);

  const reuse = await request.post("/api/auth/register", {
    data: { email: `second-${code}@example.com`, password: "Secret123!", invitationCode: code },
  });
  expect(reuse.status()).toBe(403);
  expect(await reuse.json()).toEqual({ error: "邀请码无效或不可用" });
});
