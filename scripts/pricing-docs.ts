// Regenerates PRICING_SOURCES.md from the pricing catalog.
// Run with: pnpm pricing:docs
import { writeFileSync } from "node:fs";
import { renderPricingSources } from "../src/lib/pricing/render-sources.ts";

const target = new URL("../PRICING_SOURCES.md", import.meta.url);
writeFileSync(target, renderPricingSources());
console.log(`Wrote ${target.pathname}`);
