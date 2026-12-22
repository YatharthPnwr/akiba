import { randomBytes } from "node:crypto";
import { runEngine, type EngineResult } from "@/lib/engine";
import { parseWorkload } from "@/lib/engine/schema";
import type { WorkloadLine } from "@/lib/engine/types";
import { ENGINE_VERSION, PRICING_VERSION } from "@/lib/versions";

export interface NewReport {
  slug: string;
  inputs: WorkloadLine[];
  result: EngineResult;
  pricingVersion: string;
  engineVersion: string;
}

/** Where reports are written; the real one is Postgres, tests pass a fake. */
export type InsertReport = (report: NewReport) => Promise<void>;

/** 12 URL-safe characters (72 random bits): unguessable, short enough to share. */
export function newSlug(): string {
  return randomBytes(9).toString("base64url");
}

export const SLUG_PATTERN = /^[A-Za-z0-9_-]{12}$/;

export type CreateResult =
  | { ok: true; slug: string; result: EngineResult }
  | { ok: false; issues: { path: string; message: string }[] };

/**
 * Validate the posted workload, run the engine on the server and store both.
 * Any numbers the browser sent besides the workload are ignored, so a shared
 * report can't show savings the engine didn't compute.
 */
export async function createReport(
  body: unknown,
  insert: InsertReport,
  makeSlug: () => string = newSlug,
): Promise<CreateResult> {
  const lines = typeof body === "object" && body !== null && "lines" in body ? body.lines : undefined;
  const parsed = parseWorkload(lines);
  if (!parsed.ok) return { ok: false, issues: parsed.issues };

  const result = runEngine(parsed.lines);
  const slug = makeSlug();
  await insert({
    slug,
    inputs: parsed.lines,
    result,
    pricingVersion: PRICING_VERSION,
    engineVersion: ENGINE_VERSION,
  });
  return { ok: true, slug, result };
}
