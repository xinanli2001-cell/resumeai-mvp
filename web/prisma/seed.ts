import bcrypt from "bcryptjs";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "../src/lib/db";
import { isLegacyDemoEmail, isLegacyDemoPassword } from "../src/lib/auth/password";

function requiredCredential(name: "ADMIN_EMAIL" | "ADMIN_PASSWORD" | "DEMO_USER_EMAIL" | "DEMO_USER_PASSWORD") {
  const value = process.env[name];
  if (!value?.trim()) throw new Error(`${name} is required for database seeding`);
  return value;
}

function validatePassword(name: "ADMIN_PASSWORD" | "DEMO_USER_PASSWORD", password: string) {
  if (password.length < 12) throw new Error(`${name} must be at least 12 characters`);
  if (isLegacyDemoPassword(password)) {
    throw new Error(`${name} must not use a historical demo password`);
  }
}

function seedEmail(name: "ADMIN_EMAIL" | "DEMO_USER_EMAIL") {
  const email = requiredCredential(name).trim().toLowerCase();
  if (!z.email().safeParse(email).success) throw new Error(`${name} must be a valid email`);
  if (isLegacyDemoEmail(email)) throw new Error(`${name} must not reuse a historical demo account`);
  return email;
}

async function createUserIfMissing(data: Omit<Prisma.UserCreateInput, "passwordHash">, password: string) {
  const existing = await db.user.findUnique({ where: { email: data.email } });
  if (existing) {
    if (existing.role !== data.role) throw new Error(`Refusing to change role for ${data.email}`);
    return;
  }
  await db.user.create({ data: { ...data, passwordHash: await bcrypt.hash(password, 12) } });
}

async function main() {
  const seedDemo = process.env.SEED_DEMO === "true";
  const local = process.env.APP_ENV === "local" && process.env.NODE_ENV !== "production"
    && process.env.DATABASE_URL?.startsWith("file:");
  if (seedDemo && !local) throw new Error("Demo account seeding requires local SQLite");

  const adminEmail = seedEmail("ADMIN_EMAIL");
  const adminPassword = requiredCredential("ADMIN_PASSWORD");
  validatePassword("ADMIN_PASSWORD", adminPassword);
  const demoEmail = seedDemo ? seedEmail("DEMO_USER_EMAIL") : undefined;
  const demoPassword = seedDemo ? requiredCredential("DEMO_USER_PASSWORD") : undefined;
  if (demoEmail === adminEmail) throw new Error("Use a separate email for the demo user");
  if (demoPassword) validatePassword("DEMO_USER_PASSWORD", demoPassword);

  await createUserIfMissing({
    email: adminEmail,
    role: "ADMIN",
    quotaLimit: 999999,
    profile: { create: { name: "Admin", contactEmail: adminEmail, languages: [] } },
  }, adminPassword);

  if (demoEmail && demoPassword) {
    await createUserIfMissing({
      email: demoEmail,
      role: "USER",
      quotaLimit: 20,
      profile: {
        create: {
          name: "Demo Student",
          location: "Sydney",
          targetTitle: "AI Engineer Intern",
          contactEmail: demoEmail,
          languages: ["English", "Mandarin"],
        },
      },
      experiences: {
        create: {
          type: "PROJECT",
          title: "Aspect-Based Sentiment Analysis",
          role: "Project Lead",
          rawText: "Built ABSA workflow with data cleaning, model evaluation, and error analysis.",
          structuredFields: {},
          skills: ["Python", "BERT", "RoBERTa"],
          tags: ["NLP", "Machine Learning"],
          metrics: [],
        },
      },
    }, demoPassword);
  }

  await db.template.upsert({
    where: { id: "system-zh-compact" },
    update: {
      name: "中文紧凑",
      ownerUserId: null,
      baseTemplateId: null,
      isSystem: true,
      config: {
        sectionOrder: ["SUMMARY", "EDUCATION", "PROJECT", "INTERNSHIP", "WORK", "SKILL"],
        font: { family: "system-ui", sizePt: 10.5 },
        spacing: { sectionGap: 12, lineHeight: 1.35 },
        color: { primary: "#004ac6", text: "#0b1c30" },
        heading: { style: "bar", uppercase: false },
        header: { align: "left", showContactIcons: false },
      },
    },
    create: {
      id: "system-zh-compact",
      name: "中文紧凑",
      ownerUserId: null,
      baseTemplateId: null,
      isSystem: true,
      config: {
        sectionOrder: ["SUMMARY", "EDUCATION", "PROJECT", "INTERNSHIP", "WORK", "SKILL"],
        font: { family: "system-ui", sizePt: 10.5 },
        spacing: { sectionGap: 12, lineHeight: 1.35 },
        color: { primary: "#004ac6", text: "#0b1c30" },
        heading: { style: "bar", uppercase: false },
        header: { align: "left", showContactIcons: false },
      },
    },
  });

  await db.template.upsert({
    where: { id: "system-en-classic" },
    update: {
      name: "English Classic",
      ownerUserId: null,
      baseTemplateId: null,
      isSystem: true,
      config: {
        sectionOrder: ["SUMMARY", "EDUCATION", "WORK", "INTERNSHIP", "PROJECT", "SKILL"],
        font: { family: "Georgia", sizePt: 11 },
        spacing: { sectionGap: 16, lineHeight: 1.45 },
        color: { primary: "#004ac6", text: "#0b1c30" },
        heading: { style: "underline", uppercase: false },
        header: { align: "center", showContactIcons: false },
      },
    },
    create: {
      id: "system-en-classic",
      name: "English Classic",
      ownerUserId: null,
      baseTemplateId: null,
      isSystem: true,
      config: {
        sectionOrder: ["SUMMARY", "EDUCATION", "WORK", "INTERNSHIP", "PROJECT", "SKILL"],
        font: { family: "Georgia", sizePt: 11 },
        spacing: { sectionGap: 16, lineHeight: 1.45 },
        color: { primary: "#004ac6", text: "#0b1c30" },
        heading: { style: "underline", uppercase: false },
        header: { align: "center", showContactIcons: false },
      },
    },
  });
}

main()
  .then(async () => db.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
