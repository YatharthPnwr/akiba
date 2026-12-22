import { integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { EngineResult } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/engine/types";

/** A saved, shareable report. Holds workload numbers only: no email, company or IP. */
export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  inputs: jsonb("inputs").$type<WorkloadLine[]>().notNull(),
  /** Computed on the server when saved, never taken from the browser. */
  result: jsonb("result").$type<EngineResult>().notNull(),
  pricingVersion: text("pricing_version").notNull(),
  engineVersion: text("engine_version").notNull(),
});

/** Fixed-window request counters. The key holds a salted hash of the IP, never the IP. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.key, t.windowStart] })],
);
