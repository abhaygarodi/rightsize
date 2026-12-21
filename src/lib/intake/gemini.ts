import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";

/** The one LLM call the app makes. Kept behind an interface so tests use a fake. */
export interface IntakeModelRequest {
  system: string;
  user: string;
  jsonSchema: Record<string, unknown>;
  maxOutputTokens: number;
  timeoutMs: number;
}

export interface IntakeModelResponse {
  text: string;
  finishReason: string | null;
  usage: { inputTokens: number; outputTokens: number } | null;
}

export interface IntakeModel {
  /** Model id, e.g. "gemini-3.5-flash-lite". */
  name: string;
  generate(req: IntakeModelRequest): Promise<IntakeModelResponse>;
}

export type ProviderFailure = "timeout" | "rate_limited" | "provider_error";

export class IntakeProviderError extends Error {
  constructor(
    public kind: ProviderFailure,
    message: string,
  ) {
    super(message);
    this.name = "IntakeProviderError";
  }
}

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export function createGeminiModel(apiKey: string, name: string = DEFAULT_GEMINI_MODEL): IntakeModel {
  const ai = new GoogleGenAI({ apiKey });
  return {
    name,
    async generate(req) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), req.timeoutMs);
      try {
        const res = await ai.models.generateContent({
          model: name,
          contents: [{ role: "user", parts: [{ text: req.user }] }],
          config: {
            systemInstruction: req.system,
            responseMimeType: "application/json",
            responseJsonSchema: req.jsonSchema,
            maxOutputTokens: req.maxOutputTokens,
            // Extraction needs reading, not reasoning; thinking tokens are billed as output.
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            abortSignal: controller.signal,
            // One quick retry on a 5xx only (the free tier returns them under load; they are not
            // billed). Never on 429: the user goes to the form instead. abortSignal bounds the total.
            httpOptions: {
              timeout: req.timeoutMs,
              retryOptions: { attempts: 2, httpStatusCodes: [500, 502, 503, 504], initialDelay: 0.5, maxDelay: 1 },
            },
          },
        });
        const u = res.usageMetadata;
        return {
          text: res.text ?? "",
          finishReason: res.candidates?.[0]?.finishReason ?? null,
          usage: u
            ? {
                inputTokens: u.promptTokenCount ?? 0,
                outputTokens: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0),
              }
            : null,
        };
      } catch (err) {
        if (controller.signal.aborted) throw new IntakeProviderError("timeout", "Gemini call timed out");
        if (err instanceof ApiError && err.status === 429) {
          throw new IntakeProviderError("rate_limited", "Gemini rate limit reached");
        }
        throw new IntakeProviderError("provider_error", err instanceof Error ? err.message : "Gemini call failed");
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
