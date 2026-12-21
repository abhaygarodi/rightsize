import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderPricingSources } from "./pricing-doc";

describe("PRICING_SOURCES.md", () => {
  it("matches the prices the engine uses (run `npm run docs:pricing` if this fails)", () => {
    const onDisk = readFileSync("PRICING_SOURCES.md", "utf8").replace(/\r\n/g, "\n");
    expect(onDisk).toBe(renderPricingSources());
  });
});
