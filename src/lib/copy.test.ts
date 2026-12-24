import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FAQ, HERO, HERO_TEXT } from "./copy";

const doc = readFileSync(join(process.cwd(), "LANDING_COPY.md"), "utf8");
const words = (text: string) => text.trim().split(/\s+/).length;

describe("landing copy", () => {
  it("stays within the brief's limits", () => {
    expect(words(HERO_TEXT)).toBeLessThanOrEqual(10);
    expect(words(HERO.subheadline)).toBeLessThanOrEqual(25);
    expect(FAQ).toHaveLength(5);
  });

  it("matches LANDING_COPY.md", () => {
    for (const text of [HERO_TEXT, HERO.subheadline, HERO.cta, ...FAQ.flatMap(({ q, a }) => [q, a])]) {
      expect(doc).toContain(text);
    }
  });
});
