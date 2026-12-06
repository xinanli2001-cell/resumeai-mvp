import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "../src/lib/config/env";
import { createProvider } from "../src/lib/llm/provider";
import {
  evaluateQualityPilot,
  QualityPilotFixtureSchema,
  renderQualityPilotReport,
} from "../src/lib/quality-pilot";
import { assertRealQualityPilotConfig } from "../src/lib/quality-pilot/run-config";
import { applyEnvFileDefaults } from "../src/lib/quality-pilot/local-env";

function timestampForFile(date: Date) {
  return date.toISOString().replace(/[:.]/g, "-");
}

function loadLocalEnvDefaults() {
  const envPath = path.join(process.cwd(), ".env");
  if (existsSync(envPath)) applyEnvFileDefaults(readFileSync(envPath, "utf8"), process.env);
}

async function loadFixture() {
  const fixturePath = path.join(process.cwd(), "scripts/fixtures/real-ai-quality-pilot.json");
  const raw = await readFile(fixturePath, "utf8");
  return QualityPilotFixtureSchema.parse(JSON.parse(raw));
}

export async function runQualityPilot() {
  const config = env();
  const providerName = config.LLM_PROVIDER;
  const key = providerName === "openai" ? config.OPENAI_API_KEY : config.DEEPSEEK_API_KEY;
  assertRealQualityPilotConfig({ provider: providerName, hasApiKey: Boolean(key.trim()) });

  const fixture = await loadFixture();
  const provider = createProvider();
  if (provider.name === "mock") {
    throw new Error("Real AI quality pilot must not use the mock provider.");
  }
  if (provider.name !== providerName) {
    throw new Error(`Real AI quality pilot did not initialize the configured ${providerName} provider.`);
  }

  const importResult = await provider.extractStructuredExperience(fixture.experience.rawText);
  const experience = importResult.experiences[0];
  if (!experience) {
    throw new Error(`${provider.name} returned no structured experience; rewrite cannot be evaluated.`);
  }

  const jdResult = await provider.parseJobDescription(fixture.jobDescription.rawText);
  const rewriteResult = await provider.rewriteExperience({
    experience: {
      type: experience.type,
      title: experience.title,
      organization: experience.organization,
      role: experience.role,
      rawText: fixture.experience.rawText,
      skills: experience.skills,
      tags: experience.tags,
      metrics: experience.achievements,
    },
    jd: jdResult,
    mode: "PACKAGING",
    languageMode: "BILINGUAL",
  });

  const evaluation = evaluateQualityPilot({ fixture, importResult, jdResult, rewriteResult });
  const generatedAt = new Date();
  const report = renderQualityPilotReport({
    generatedAt: generatedAt.toISOString(),
    providerName: provider.name,
    model: provider.name === "openai" ? config.OPENAI_MODEL : config.DEEPSEEK_MODEL,
    evaluation,
    outputs: { importResult, jdResult, rewriteResult },
  });
  return { report, evaluation, generatedAt };
}

async function main() {
  loadLocalEnvDefaults();
  const { report, evaluation, generatedAt } = await runQualityPilot();
  const reportDirectory = path.join(process.cwd(), ".reports/real-ai-pilot");
  const reportPath = path.join(reportDirectory, `${timestampForFile(generatedAt)}.md`);

  await mkdir(reportDirectory, { recursive: true });
  await writeFile(reportPath, report, "utf8");

  console.log(
    `Real AI quality pilot complete: ${evaluation.summary.pass} pass, ${evaluation.summary.warning} warning, ${evaluation.summary.fail} fail.`,
  );
  console.log(`Report: ${reportPath}`);

  if (evaluation.summary.fail > 0) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`Real AI quality pilot failed: ${message.replace(/sk-[A-Za-z0-9_-]{8,}/g, "[REDACTED]")}`);
    process.exitCode = 1;
  });
}
