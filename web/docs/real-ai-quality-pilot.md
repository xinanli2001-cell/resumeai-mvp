# Real AI quality pilot

Keep free staging on `LLM_PROVIDER=mock`. The paid pilot rejects mock mode. It sends the de-identified text fixture to the selected provider for extraction, job description parsing and rewriting. It does not evaluate real file parsing.

## Offline checks

```bash
pnpm exec vitest run tests/unit/quality-pilot.test.ts tests/unit/openai-provider.test.ts
```

These tests intercept requests and supply synthetic responses. They check both provider paths, the configured model in the report and OpenAI PDF and image request formats.

## Paid evaluation

Only run after approving a budget. From `web/`, use the normal local environment with `DATABASE_URL` set. Supply secrets privately. Choose one provider and a model available to that account.

| Provider | Key | Model |
| --- | --- | --- |
| `LLM_PROVIDER=openai` | `OPENAI_API_KEY` | `OPENAI_MODEL` |
| `LLM_PROVIDER=deepseek` | `DEEPSEEK_API_KEY` | `DEEPSEEK_MODEL` |

Run `pnpm quality:pilot` and inspect the report under `.reports/real-ai-pilot/`. The model label records the requested model. Compare the output with the source, especially dates, metrics, individual contributions and unsupported claims. Record human judgments separately. A passing fixture cannot establish general quality.
