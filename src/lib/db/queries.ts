import { eq, sql } from "drizzle-orm";
import type { CountHit } from "@/lib/guards/rateLimit";
import type { InsertLead } from "@/lib/leads/create";
import type { InsertReport } from "@/lib/reports/create";
import { getDb } from "./client";
import { leads, rateLimits, reports } from "./schema";

export const insertReport: InsertReport = async (report) => {
  await getDb().insert(reports).values(report);
};

export const insertLead: InsertLead = async (lead) => {
  await getDb().insert(leads).values(lead);
};

export async function findReport(slug: string) {
  const rows = await getDb().select().from(reports).where(eq(reports.slug, slug)).limit(1);
  return rows[0] ?? null;
}

/** One atomic upsert: no read-then-write race between parallel requests. */
export const countHit: CountHit = async (key, windowStart) => {
  const rows = await getDb()
    .insert(rateLimits)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });
  return rows[0].count;
};
