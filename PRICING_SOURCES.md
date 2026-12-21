# Pricing sources

Every price the cost engine uses, with the official page it came from and the date it was read.
This file is generated from `src/data/models.ts` by `npm run docs:pricing`; a test fails if the two disagree.
All prices are USD per 1M tokens for standard (non-priority) API traffic.

## OpenAI
- GPT-6.3 Astra: input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Prompt caching (GPT-6.3 Astra, automatic, 30-min TTL, min 1024 tokens): read $0.4, no write charge per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-21
- Batch API (GPT-6.3 Astra): input $4 / output $20 / cache read $0.2 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-6.2 Sol: input $2 / output $10 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Prompt caching (GPT-6.2 Sol, automatic, 30-min TTL, min 1024 tokens): read $0.1, no write charge per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-21
- Batch API (GPT-6.2 Sol): input $1 / output $5 / cache read $0.05 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-6.1 Terra: input $1 / output $5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Prompt caching (GPT-6.1 Terra, automatic, 30-min TTL, min 1024 tokens): read $0.05, no write charge per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-21
- Batch API (GPT-6.1 Terra): input $0.5 / output $2.5 / cache read $0.025 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-6 Luna: input $0.1 / output $0.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Prompt caching (GPT-6 Luna, automatic, 30-min TTL, min 1024 tokens): read $0.01, no write charge per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-21
- Batch API (GPT-6 Luna): input $0.05 / output $0.25 / cache read $0.005 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-5.6 Sol: input $5 / output $30 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Prompt caching (GPT-5.6 Sol, automatic, 30-min TTL, min 1024 tokens): read $0.5, no write charge per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-21
- Batch API (GPT-5.6 Sol): input $2.5 / output $15 / cache read $0.25 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-5.4 mini: input $0.75 / output $4.5 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Prompt caching (GPT-5.4 mini, automatic, 5-min TTL, min 1024 tokens): read $0.075, no write charge per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-21
  - Assumption: Minimum varies by request settings on pre-5.6 models; 1,024 tokens assumed.
- Batch API (GPT-5.4 mini): input $0.375 / output $2.25 / cache read $0.0375 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- GPT-5.4 nano: input $0.2 / output $1.25 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21
- Prompt caching (GPT-5.4 nano, automatic, 5-min TTL, min 1024 tokens): read $0.02, no write charge per 1M tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-21
  - Assumption: Minimum varies by request settings on pre-5.6 models; 1,024 tokens assumed.
- Batch API (GPT-5.4 nano): input $0.1 / output $0.625 / cache read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-21

## Anthropic
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching (Claude Fable 5.2, opt-in, 5-min TTL, min 512 tokens): write $10 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-21
- Batch API (Claude Fable 5.2): input $4 / output $20 / cache read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Opus 5.5: input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching (Claude Opus 5.5, opt-in, 5-min TTL, min 512 tokens): write $5 / read $0.2 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-21
- Batch API (Claude Opus 5.5): input $2 / output $10 / cache read $0.1 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching (Claude Sonnet 5.5, opt-in, 5-min TTL, min 512 tokens): write $2.5 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-21
- Batch API (Claude Sonnet 5.5): input $1 / output $5 / cache read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Haiku 5.5: input $0.1 / output $0.5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching (Claude Haiku 5.5, opt-in, 5-min TTL, min 512 tokens): write $0.125 / read $0.01 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-21
- Batch API (Claude Haiku 5.5): input $0.05 / output $0.25 / cache read $0.005 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Opus 4.8: input $5 / output $25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching (Claude Opus 4.8, opt-in, 5-min TTL, min 1024 tokens): write $6.25 / read $0.5 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-21
- Batch API (Claude Opus 4.8): input $2.5 / output $12.5 / cache read $0.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Sonnet 4.6: input $3 / output $15 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching (Claude Sonnet 4.6, opt-in, 5-min TTL, min 1024 tokens): write $3.75 / read $0.3 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-21
- Batch API (Claude Sonnet 4.6): input $1.5 / output $7.5 / cache read $0.15 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Claude Haiku 4.5: input $1 / output $5 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21
- Prompt caching (Claude Haiku 4.5, opt-in, 5-min TTL, min 4096 tokens): write $1.25 / read $0.1 per 1M tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-21
- Batch API (Claude Haiku 4.5): input $0.5 / output $2.5 / cache read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-21

## Google Gemini
- Gemini Carbon: input $4 / output $20 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Prompt caching (Gemini Carbon, automatic, 5-min TTL, min 4096 tokens): read $0.2, no write charge per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-21
  - Assumption: Implicit cache: no guaranteed retention; 5-minute TTL assumed.
- Batch API (Gemini Carbon): input $2 / output $10 / cache read $0.1 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Gemini Neon: input $3 / output $15 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Prompt caching (Gemini Neon, automatic, 5-min TTL, min 4096 tokens): read $0.15, no write charge per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-21
  - Assumption: Implicit cache: no guaranteed retention; 5-minute TTL assumed.
- Batch API (Gemini Neon): input $1.5 / output $7.5 / cache read $0.075 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Gemini Helium: input $1.5 / output $7.5 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Prompt caching (Gemini Helium, automatic, 5-min TTL, min 4096 tokens): read $0.075, no write charge per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-21
  - Assumption: Implicit cache: no guaranteed retention; 5-minute TTL assumed.
- Batch API (Gemini Helium): input $0.75 / output $3.75 / cache read $0.0375 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Gemini 3.8 Flash: input $1.5 / output $7.5 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Prompt caching (Gemini 3.8 Flash, automatic, 5-min TTL, min 4096 tokens): read $0.15, no write charge per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-21
  - Assumption: Implicit cache: no guaranteed retention; 5-minute TTL assumed.
- Batch API (Gemini 3.8 Flash): input $0.75 / output $3.75 / cache read $0.075 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
  - Note: Uses the price that takes effect on 2027-01-01, because reports project the coming months.
- Gemini 3.5 Flash-Lite: input $0.3 / output $2.5 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Prompt caching (Gemini 3.5 Flash-Lite, automatic, 5-min TTL, min 4096 tokens): read $0.03, no write charge per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-21
  - Assumption: Minimum not listed for 3.5 Flash-Lite; 4,096 assumed (same as Gemini 4). No guaranteed retention; 5-minute TTL assumed.
- Batch API (Gemini 3.5 Flash-Lite): input $0.15 / output $1.25 / cache read $0.015 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Gemini 3.1 Pro (preview): input $2 / output $12 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Prompt caching (Gemini 3.1 Pro (preview), automatic, 5-min TTL, min 4096 tokens): read $0.2, no write charge per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-21
  - Assumption: Implicit cache: no guaranteed retention; 5-minute TTL assumed.
- Batch API (Gemini 3.1 Pro (preview)): input $1 / output $6 / cache read $0.2 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Gemini 2.5 Flash-Lite: input $0.1 / output $0.4 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21
- Prompt caching (Gemini 2.5 Flash-Lite, automatic, 5-min TTL, min 2048 tokens): read $0.01, no write charge per 1M tokens — https://aistudio.google.com/docs/caching — checked 2026-12-21
  - Assumption: Implicit cache: no guaranteed retention; 5-minute TTL assumed.
- Batch API (Gemini 2.5 Flash-Lite): input $0.05 / output $0.2 / cache read $0.01 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-21

## Mistral
- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Prompt caching (Mistral Large 4, automatic, 5-min TTL, min 1024 tokens): read $0.07, no write charge per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
  - Assumption: Page lists cached-input prices only; automatic caching, 5-minute TTL and 1,024-token minimum are assumptions.
- Batch API (Mistral Large 4): input $0.35 / output $1.05 / cache read $0.035 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
- Mistral 5 Flash: input $0.21 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Prompt caching (Mistral 5 Flash, automatic, 5-min TTL, min 1024 tokens): read $0.025, no write charge per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
  - Assumption: Page lists cached-input prices only; automatic caching, 5-minute TTL and 1,024-token minimum are assumptions.
- Batch API (Mistral 5 Flash): input $0.105 / output $0.3 / cache read $0.0125 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
- Mistral 5 Nano: input $0.105 / output $0.3 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Prompt caching (Mistral 5 Nano, automatic, 5-min TTL, min 1024 tokens): read $0.0125, no write charge per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
  - Assumption: Page lists cached-input prices only; automatic caching, 5-minute TTL and 1,024-token minimum are assumptions.
- Batch API (Mistral 5 Nano): input $0.0525 / output $0.15 / cache read $0.0063 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21
- Mistral Small 4: input $0.15 / output $0.6 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-21
- Batch API (Mistral Small 4): input $0.075 / output $0.3 per 1M tokens — https://mistral.ai/pricing — checked 2026-12-21

## DeepSeek
- DeepSeek V4 Pro (peak hours): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- DeepSeek V4 Pro (off-peak): input $0.66 / output $1.98 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Engine uses the time-weighted blend (35 of 168 hours a week are peak): input $0.7975 / output $2.3925 / cache hit $0.0266
- Prompt caching (DeepSeek V4 Pro, automatic, 60-min TTL, min 64 tokens): read $0.044 (peak), no write charge per 1M tokens — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-21
  - Assumption: Docs say unused entries clear within hours to days and give no minimum; 60-minute TTL and 64-token minimum are assumptions.
  - Note: Peak $1.32 / $3.96 (cache hit $0.044); off-peak half that. Standard price is the time-weighted blend.
- DeepSeek V4.1 Flash (peak hours): input $0.3 / output $1.2 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
- DeepSeek V4.1 Flash (off-peak): input $0.15 / output $0.6 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-21
  - Engine uses the time-weighted blend (35 of 168 hours a week are peak): input $0.1812 / output $0.725 / cache hit $0.0036
- Prompt caching (DeepSeek V4.1 Flash, automatic, 60-min TTL, min 64 tokens): read $0.006 (peak), no write charge per 1M tokens — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-21
  - Assumption: Docs say unused entries clear within hours to days and give no minimum; 60-minute TTL and 64-token minimum are assumptions.
  - Note: Peak $0.30 / $1.20 (cache hit $0.006); off-peak half that. Standard price is the time-weighted blend.

## Groq (open-weight)
- gpt-oss-120b on Groq: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-21
- Prompt caching (gpt-oss-120b on Groq, automatic, 5-min TTL, min 1024 tokens): read $0.165, no write charge per 1M tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-21
  - Assumption: Docs: 50% discount on cached input for gpt-oss models. TTL and minimum not checked; 5 minutes and 1,024 tokens assumed.
- Batch API (gpt-oss-120b on Groq): input $0.165 / output $0.355 / cache read $0.165 per 1M tokens — https://console.groq.com/docs/batch — checked 2026-12-21
- gpt-oss-20b on Groq: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-21
- Prompt caching (gpt-oss-20b on Groq, automatic, 5-min TTL, min 1024 tokens): read $0.085, no write charge per 1M tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-21
  - Assumption: Docs: 50% discount on cached input for gpt-oss models. TTL and minimum not checked; 5 minutes and 1,024 tokens assumed.
- Batch API (gpt-oss-20b on Groq): input $0.085 / output $0.18 / cache read $0.085 per 1M tokens — https://console.groq.com/docs/batch — checked 2026-12-21

## Together AI (open-weight)
- Kimi K3.1 Pro on Together: input $2 / output $10 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- Prompt caching (Kimi K3.1 Pro on Together, automatic, 5-min TTL, min 1024 tokens): read $0.2, no write charge per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
  - Assumption: Page lists cached-input prices only; automatic caching, 5-minute TTL and 1,024-token minimum are assumptions.
- DeepSeek V4.1 Flash on Together: input $0.24 / output $0.96 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
- Prompt caching (DeepSeek V4.1 Flash on Together, automatic, 5-min TTL, min 1024 tokens): read $0.0048, no write charge per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
  - Assumption: Page lists cached-input prices only; automatic caching, 5-minute TTL and 1,024-token minimum are assumptions.
- Qwen3.5 9B on Together: input $0.17 / output $0.25 per 1M tokens — https://www.together.ai/pricing — checked 2026-12-21
