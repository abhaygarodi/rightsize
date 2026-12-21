import { readFileSync, writeFileSync } from "node:fs";
import { renderModelTiers, renderPricingSources, renderPromptsDoc } from "@/lib/docs";

writeFileSync("PRICING_SOURCES.md", renderPricingSources());
writeFileSync("MODEL_TIERS.md", renderModelTiers());
writeFileSync("PROMPTS.md", renderPromptsDoc(readFileSync("PROMPTS.md", "utf8").replace(/\r\n/g, "\n")));
console.log("Wrote PRICING_SOURCES.md, MODEL_TIERS.md and PROMPTS.md");
