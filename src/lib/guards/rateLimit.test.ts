import { describe, expect, it } from "vitest";
import { allowGlobal, allowRequest, intakeDailyRule, RULES, visitorKey, windowStart, type CountHit } from "./rateLimit";

function memoryCounter(): CountHit {
  const counts = new Map<string, number>();
  return async (key, start) => {
    const k = `${key}@${start.toISOString()}`;
    const next = (counts.get(k) ?? 0) + 1;
    counts.set(k, next);
    return next;
  };
}

const headersFor = (ip: string) => new Headers({ "x-forwarded-for": `${ip}, 10.0.0.1` });

describe("rate limit", () => {
  it("rounds down to the start of the window", () => {
    expect(windowStart(new Date("2026-12-22T10:59:59Z"), 3600).toISOString()).toBe("2026-12-22T10:00:00.000Z");
  });

  it("hashes the IP instead of storing it", () => {
    const key = visitorKey(headersFor("203.0.113.7"), RULES.reports, "salt");
    expect(key).toMatch(/^reports:[0-9a-f]{32}$/);
    expect(key).not.toContain("203.0.113.7");
    expect(visitorKey(headersFor("203.0.113.7"), RULES.reports, "other")).not.toBe(key);
  });

  it("blocks after the limit and resets in the next window", async () => {
    const count = memoryCounter();
    const rule = { name: "t", limit: 2, windowSeconds: 60 };
    const now = new Date("2026-12-22T10:00:10Z");
    const h = headersFor("198.51.100.1");

    expect(await allowRequest(h, rule, count, now)).toBe(true);
    expect(await allowRequest(h, rule, count, now)).toBe(true);
    expect(await allowRequest(h, rule, count, now)).toBe(false);
    // Another visitor is not affected.
    expect(await allowRequest(headersFor("198.51.100.2"), rule, count, now)).toBe(true);
    // The next window starts fresh.
    expect(await allowRequest(h, rule, count, new Date("2026-12-22T10:01:00Z"))).toBe(true);
  });

  it("caps intake calls for everyone at once, whoever sends them", async () => {
    const count = memoryCounter();
    const rule = intakeDailyRule({ INTAKE_DAILY_LIMIT: "2" });
    const now = new Date("2026-12-22T10:00:00Z");
    expect(await allowGlobal(rule, count, now)).toBe(true);
    expect(await allowGlobal(rule, count, now)).toBe(true);
    expect(await allowGlobal(rule, count, now)).toBe(false);
    expect(await allowGlobal(rule, count, new Date("2026-12-23T00:00:01Z"))).toBe(true);
    // A missing or bad value falls back to the default rather than "no limit".
    expect(intakeDailyRule({ INTAKE_DAILY_LIMIT: "lots" }).limit).toBe(150);
  });
});
