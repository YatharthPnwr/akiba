// Regenerates MODEL_TIERS.md from the tier data.
// Run with: pnpm tiers:docs
import { writeFileSync } from "node:fs";
import { renderModelTiers } from "../src/lib/tiers/render-tiers.ts";

const target = new URL("../MODEL_TIERS.md", import.meta.url);
writeFileSync(target, renderModelTiers());
console.log(`Wrote ${target.pathname}`);
