import { createHash } from "node:crypto";

export interface RateRule {
  /** Short name of what is limited, e.g. "reports". */
  name: string;
  limit: number;
  windowSeconds: number;
}

export const RULES = {
  reports: { name: "reports", limit: 20, windowSeconds: 60 * 60 },
} as const satisfies Record<string, RateRule>;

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
