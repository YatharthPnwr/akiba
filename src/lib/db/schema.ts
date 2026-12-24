import { boolean, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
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

/**
 * Someone who asked Meterline to get in touch or wants price alerts. The only
 * table with personal data; shared report pages never read it.
 */
export const leads = pgTable("leads", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  reportSlug: text("report_slug")
    .notNull()
    .references(() => reports.slug),
  email: text("email").notNull(),
  company: text("company"),
  role: text("role"),
  /** Self-reported total monthly spend, one of SPEND_BAND_VALUES. */
  spendBand: text("spend_band"),
  wantsCall: boolean("wants_call").notNull(),
  wantsPriceAlerts: boolean("wants_price_alerts").notNull(),
  /** Computed on the server from the saved report, so sales can sort by size. */
  currentMonthlyUsd: integer("current_monthly_usd").notNull(),
  monthlySavingsUsd: integer("monthly_savings_usd").notNull(),
});
