import type { TaskType } from "@/lib/domain";

/**
 * Every judgment call the engine makes lives here, so the report can show it
 * and a reviewer can disagree with one number instead of reading the code.
 */

/** 730 hours: the average month (8,760 h / 12). */
export const HOURS_PER_MONTH = 730;
export const MINUTES_PER_MONTH = HOURS_PER_MONTH * 60;

/** Meterline committed-capacity discount: flat 20% off list price (given in the brief). */
export const COMMITTED_DISCOUNT = 0.2;

/**
 * Share of requests a simple router can send to the provider's small model
 * while the rest stay on the main model.
 *
 * Why these numbers: RouteLLM (Ong et al., 2024, arXiv:2406.18665) kept 95% of
 * GPT-4 quality while sending well over half of MT-Bench queries to a weaker
 * model, using a trained router. Our users have no trained router on day one,
 * so we take roughly half of that, and less again for code and agents, where
 * one weak step spoils the whole task.
 */
export const ROUTING_SHARE: Record<TaskType, number> = {
  chat: 0.4,
  classification: 0.3,
  summarisation: 0.3,
  codegen: 0.2,
  rag: 0.3,
  agentic: 0.15,
};

/** Result bands that decide what the results page says. */
export const EFFICIENT_MAX_MONTHLY_SAVINGS = 50;
export const EFFICIENT_MAX_SAVINGS_SHARE = 0.05;
export const HIGH_MONTHLY_SAVINGS = 1000;
