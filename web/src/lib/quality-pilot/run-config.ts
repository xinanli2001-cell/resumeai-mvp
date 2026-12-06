type QualityPilotConfig = {
  provider: string | undefined;
  hasApiKey: boolean;
};

export function assertRealQualityPilotConfig({ provider, hasApiKey }: QualityPilotConfig) {
  if (provider !== "deepseek" && provider !== "openai") {
    throw new Error("Real AI quality pilot requires LLM_PROVIDER=deepseek or openai.");
  }
  if (!hasApiKey) {
    throw new Error(
      provider === "openai"
        ? "Real AI quality pilot requires OPENAI_API_KEY."
        : "Real AI quality pilot requires DEEPSEEK_API_KEY.",
    );
  }
}
