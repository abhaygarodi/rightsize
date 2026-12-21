import { readFileSync, writeFileSync } from "node:fs";
import { renderPricingSources, renderPromptsDoc } from "@/lib/docs";

writeFileSync("PRICING_SOURCES.md", renderPricingSources());
writeFileSync("PROMPTS.md", renderPromptsDoc(readFileSync("PROMPTS.md", "utf8").replace(/\r\n/g, "\n")));
console.log("Wrote PRICING_SOURCES.md and PROMPTS.md");
