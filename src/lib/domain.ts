/**
 * Core vocabulary shared by the form, the intake parser and the cost engine.
 * Keep this file free of runtime dependencies so every layer can import it.
 */

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
  "together",
] as const;
export type ProviderId = (typeof PROVIDERS)[number];

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
  together: "Together AI (open-weight)",
};

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "codegen",
  "rag",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  codegen: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_REQUIREMENTS = ["frontier", "good_enough", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

/**
 * Quality tier of a model for one task type.
 * 1 = frontier, 2 = strong, 3 = works for simple cases. `null` = not suitable.
 */
export type Tier = 1 | 2 | 3;

/** The worst tier that still satisfies each quality requirement. */
export const MAX_TIER_FOR: Record<QualityRequirement, Tier> = {
  frontier: 1,
  good_enough: 2,
  cheapest: 3,
};

export const TIER_LABELS: Record<Tier, string> = {
  1: "Frontier",
  2: "Strong",
  3: "Basic",
};
