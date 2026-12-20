// Imports use the .ts extension so `node --experimental-strip-types` can run
// scripts/pricing-docs.ts directly, with no build step.
import { CATALOG, PROVIDER_NAMES, type ModelPrice, type ProviderId } from "./catalog.ts";

const usd = (n: number) => `$${n}`;
const lifetime = (minutes: number) =>
  minutes % 60 === 0 ? `${minutes / 60} hour${minutes === 60 ? "" : "s"}` : `${minutes} minutes`;

function modelLines(m: ModelPrice): string[] {
  const flags = [m.legacy && "legacy, accepted as input only", m.preview && "preview, accepted as input only"]
    .filter(Boolean)
    .join("; ");
  const lines = [
    `- ${m.name}${flags ? ` (${flags})` : ""}: input ${usd(m.inputPerM)} / output ${usd(m.outputPerM)} per 1M tokens — ${m.sourceUrl} — checked ${m.checkedOn}`,
  ];
  if (m.cache) {
    const min = m.cache.minPrefixTokens === null ? "not published" : `${m.cache.minPrefixTokens.toLocaleString("en-US")} tokens`;
    lines.push(
      `  - Prompt caching: write ${usd(m.cache.writePerM)} / read ${usd(m.cache.readPerM)} per 1M tokens (${m.cache.automatic ? "automatic" : "opt-in"}, minimum prefix ${min}) — ${m.cache.sourceUrl} — checked ${m.checkedOn}`,
      `  - Cache lifetime: ${lifetime(m.cache.lifetime.minutes)} without use, ${m.cache.lifetime.documented ? "as documented" : "assumed (no fixed lifetime published; see DEVLOG.md)"} — ${m.cache.sourceUrl} — checked ${m.cache.lifetime.checkedOn}`,
    );
  } else {
    lines.push("  - Prompt caching: not offered for this model");
  }
  if (m.batch) {
    lines.push(
      `  - Batch: ${m.batch.discount * 100}% off input and output; ${m.batch.stacksWithCache ? "stacks with cache pricing" : "does not stack with cache pricing"} — ${m.batch.sourceUrl} — checked ${m.checkedOn}`,
    );
  } else {
    lines.push("  - Batch: no batch discount published");
  }
  if (m.priceValidUpToInputTokens) {
    lines.push(`  - Prices apply to prompts up to ${m.priceValidUpToInputTokens.toLocaleString("en-US")} input tokens`);
  }
  if (m.notes) lines.push(`  - Note: ${m.notes}`);
  return lines;
}

/** The full PRICING_SOURCES.md, generated from the catalog. */
export function renderPricingSources(): string {
  const out = [
    "# Pricing sources",
    "",
    "Every price used by Akiba's cost engine, with the official page it came from and the date it was checked.",
    "All prices are USD per 1M tokens at standard (synchronous) list price.",
    "",
    "This file is generated from `src/lib/pricing/catalog.ts` by `pnpm pricing:docs`, and a test fails if the two ever disagree.",
    "",
  ];
  const providers = Object.keys(PROVIDER_NAMES) as ProviderId[];
  for (const p of providers) {
    out.push(`## ${PROVIDER_NAMES[p]}`, "");
    for (const m of CATALOG.filter((x) => x.provider === p)) out.push(...modelLines(m));
    out.push("");
  }
  return out.join("\n");
}
