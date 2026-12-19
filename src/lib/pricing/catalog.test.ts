import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATALOG, type ProviderId } from "./catalog";
import { renderPricingSources } from "./render-sources";

describe("pricing catalog", () => {
  it("has unique ids and a dated official source for every row", () => {
    expect(new Set(CATALOG.map((m) => m.id)).size).toBe(CATALOG.length);
    for (const m of CATALOG) {
      expect(m.sourceUrl).toMatch(/^https:\/\//);
      expect(m.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(m.inputPerM).toBeGreaterThan(0);
      expect(m.outputPerM).toBeGreaterThan(0);
      if (m.cache) {
        expect(m.cache.sourceUrl).toMatch(/^https:\/\//);
        expect(m.cache.readPerM).toBeLessThan(m.inputPerM);
      }
    }
  });

  it("covers six providers with a flagship and a small model each", () => {
    const providers: ProviderId[] = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"];
    for (const p of providers) {
      const current = CATALOG.filter((m) => m.provider === p && !m.legacy && !m.preview);
      expect(current.some((m) => m.size === "flagship"), `${p} flagship`).toBe(true);
      expect(current.some((m) => m.size === "small"), `${p} small`).toBe(true);
    }
  });
});

describe("PRICING_SOURCES.md", () => {
  it("is up to date with the catalog (run `pnpm pricing:docs` if this fails)", () => {
    const onDisk = readFileSync(new URL("../../../PRICING_SOURCES.md", import.meta.url), "utf8");
    expect(onDisk).toBe(renderPricingSources());
  });
});
