import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAX_DESCRIPTION_CHARS, PROMPT_VERSION, SYSTEM_PROMPT } from "./prompt";
import { INTAKE_JSON_SCHEMA } from "./schema";

/**
 * PROMPTS.md shows the exact prompt and schema the app sends. The section
 * between the markers is generated here; `pnpm prompts:docs` rewrites it,
 * and this test fails if someone changes the prompt without doing so.
 */
const FILE = new URL("../../../PROMPTS.md", import.meta.url);
const START = "<!-- generated:prompt:start -->";
const END = "<!-- generated:prompt:end -->";

function generated(): string {
  const fence = "````";
  return [
    START,
    `### System prompt (\`${PROMPT_VERSION}\`)`,
    "",
    `The user's text (at most ${MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters) is sent as the user turn, wrapped in \`<workload_description>\` tags.`,
    "",
    `${fence}text`,
    SYSTEM_PROMPT,
    fence,
    "",
    "### Output schema (strict JSON Schema)",
    "",
    "```json",
    JSON.stringify(INTAKE_JSON_SCHEMA, null, 2),
    "```",
    END,
  ].join("\n");
}

describe("PROMPTS.md", () => {
  it("contains the prompt and schema the app actually sends", () => {
    const doc = readFileSync(FILE, "utf8");
    const before = doc.slice(0, doc.indexOf(START));
    const after = doc.slice(doc.indexOf(END) + END.length);
    expect(doc.includes(START) && doc.includes(END)).toBe(true);
    const fresh = before + generated() + after;
    if (process.env.UPDATE_PROMPTS_DOC === "1") writeFileSync(FILE, fresh);
    else expect(doc, "Run `pnpm prompts:docs` to update PROMPTS.md").toBe(fresh);
  });
});
