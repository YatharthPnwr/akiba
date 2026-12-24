import { createHash } from "node:crypto";

export interface RateRule {
  /** Short name of what is limited, e.g. "reports". */
  name: string;
  limit: number;
  windowSeconds: number;
}

export const RULES = {
  reports: { name: "reports", limit: 20, windowSeconds: 60 * 60 },
  /** Enough for a team behind one office IP to try a few phrasings. The daily cap below protects the quota. */
  intake: { name: "intake", limit: 15, windowSeconds: 60 * 60 },
  leads: { name: "leads", limit: 5, windowSeconds: 60 * 60 },
} as const satisfies Record<string, RateRule>;

/**
 * Calls per day across all visitors. The intake model runs on a free plan with
 * a daily token quota, so this stops one busy day from using it all up and
 * turning every later call into a provider error. INTAKE_DAILY_LIMIT overrides it.
 */
export function intakeDailyRule(env: Record<string, string | undefined> = process.env): RateRule {
  const fromEnv = Number(env.INTAKE_DAILY_LIMIT);
  const limit = Number.isInteger(fromEnv) && fromEnv >= 0 ? fromEnv : 150;
  return { name: "intake-all", limit, windowSeconds: 24 * 60 * 60 };
}

/** Start of the fixed window that `now` falls in. */
export function windowStart(now: Date, windowSeconds: number): Date {
  const ms = windowSeconds * 1000;
  return new Date(Math.floor(now.getTime() / ms) * ms);
}

/**
 * The visitor's IP, hashed with a server-side salt, so the database never
 * holds a raw IP. Vercel puts the client IP first in x-forwarded-for.
 */
export function visitorKey(headers: Headers, rule: RateRule, salt = process.env.IP_HASH_SALT ?? ""): string {
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
  const hash = createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
  return `${rule.name}:${hash}`;
}

/** Adds one hit to (key, window) and returns the new count. Postgres in production. */
export type CountHit = (key: string, windowStart: Date) => Promise<number>;

/** True if this request is within the limit. Counts the request either way. */
export async function allowRequest(
  headers: Headers,
  rule: RateRule,
  countHit: CountHit,
  now = new Date(),
): Promise<boolean> {
  const count = await countHit(visitorKey(headers, rule), windowStart(now, rule.windowSeconds));
  return count <= rule.limit;
}

/** Like allowRequest, but one shared counter for everyone instead of one per visitor. */
export async function allowGlobal(rule: RateRule, countHit: CountHit, now = new Date()): Promise<boolean> {
  const count = await countHit(`${rule.name}:global`, windowStart(now, rule.windowSeconds));
  return count <= rule.limit;
}
