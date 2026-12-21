import { renderPricingSources } from "@/data/pricing-doc";
import { intakeSystemPrompt } from "@/lib/intake/prompt";

/**
 * Docs that quote code are generated from it. `npm run docs` rewrites them;
 * docs.test.ts fails if a committed doc is stale.
 */

const PROMPT_START = "<!-- generated:prompt:start -->";
const PROMPT_END = "<!-- generated:prompt:end -->";

/** Replace the generated block in PROMPTS.md with the current system prompt. */
export function renderPromptsDoc(current: string): string {
  const start = current.indexOf(PROMPT_START);
  const end = current.indexOf(PROMPT_END);
  if (start === -1 || end === -1 || end < start) throw new Error("PROMPTS.md is missing the generated markers");
  const block = `${PROMPT_START}\n\`\`\`text\n${intakeSystemPrompt()}\n\`\`\`\n${PROMPT_END}`;
  return current.slice(0, start) + block + current.slice(end + PROMPT_END.length);
}

export { renderPricingSources };
