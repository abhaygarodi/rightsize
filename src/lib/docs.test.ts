import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderPricingSources, renderPromptsDoc } from "./docs";

const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");

describe("generated docs are up to date (run `npm run docs` if these fail)", () => {
  it("PRICING_SOURCES.md matches the prices the engine uses", () => {
    expect(read("PRICING_SOURCES.md")).toBe(renderPricingSources());
  });

  it("PROMPTS.md quotes the system prompt the app actually sends", () => {
    const current = read("PROMPTS.md");
    expect(current).toBe(renderPromptsDoc(current));
  });
});
