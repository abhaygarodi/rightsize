import { writeFileSync } from "node:fs";
import { renderPricingSources } from "@/data/pricing-doc";

writeFileSync("PRICING_SOURCES.md", renderPricingSources());
console.log("Wrote PRICING_SOURCES.md");
