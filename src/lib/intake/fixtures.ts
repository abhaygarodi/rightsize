import type { IntakeOutput } from "./schema";

/**
 * What a correct reading of the brief's own example looks like:
 * "We run a support bot on GPT-4-class models, about 40k chats a month,
 *  long system prompt, and a nightly job that tags 200k tickets."
 */
export const BRIEF_EXAMPLE_TEXT =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export const BRIEF_EXAMPLE_OUTPUT: IntakeOutput = {
  notWorkload: false,
  lines: [
    {
      label: "Support bot",
      taskType: "chat",
      modelMentioned: "GPT-4-class models",
      modelId: "openai/gpt-6.3-astra",
      volume: { count: 40_000, period: "month" },
      inputSize: null,
      outputSize: null,
      repeatedPrefix: "long",
      canWait: "none",
      quality: null,
    },
    {
      label: "Nightly ticket tagging",
      taskType: "classification",
      modelMentioned: null, // carried over from the support bot (prompt rule 13)
      modelId: "openai/gpt-6.3-astra",
      volume: { count: 200_000, period: "day" },
      inputSize: null,
      outputSize: null,
      repeatedPrefix: null,
      canWait: "all",
      quality: null,
    },
  ],
};
