import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

it("TESTS.md lists every test file", () => {
  const doc = readFileSync(join(process.cwd(), "TESTS.md"), "utf8");
  const files = readdirSync(join(process.cwd(), "src"), { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".test.ts"))
    .map((f) => `src/${f.replaceAll("\\", "/")}`);
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((f) => !doc.includes(f))).toEqual([]);
});
