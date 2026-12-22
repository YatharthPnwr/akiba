import { cacheLife, cacheTag } from "next/cache";
import { findReport } from "@/lib/db/queries";
import { SLUG_PATTERN } from "./create";

/**
 * A saved report, or null. Reports never change after saving, so each one
 * is cached for as long as Next allows.
 */
export async function getReport(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(`report:${slug}`);

  if (!SLUG_PATTERN.test(slug)) return null;
  const row = await findReport(slug);
  if (!row) return null;
  return {
    slug: row.slug,
    createdAt: row.createdAt.toISOString(),
    inputs: row.inputs,
    result: row.result,
    pricingVersion: row.pricingVersion,
    engineVersion: row.engineVersion,
  };
}
