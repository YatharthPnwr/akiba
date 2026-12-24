import { describe, expect, it, vi } from "vitest";
import { RESEND_URL, reportEmail, sendReportEmail } from "./report";

const report = { email: "ana@example.com", currentMonthlyUsd: 3_435, monthlySavingsUsd: 3_294 };
const url = "https://akiba.test/r/abcdefghijkl";
const config = { apiKey: "test-key", from: "Akiba <reports@akiba.test>" };
const replying = (status: number) => vi.fn(async () => new Response("{}", { status })) as unknown as typeof fetch;

describe("sendReportEmail", () => {
  it("sends the report link to the person who asked for it", async () => {
    const fetch = replying(200);
    expect(await sendReportEmail(report, url, config, fetch)).toBe(true);
    const [to, init] = vi.mocked(fetch).mock.calls[0];
    expect(to).toBe(RESEND_URL);
    expect((init!.headers as Record<string, string>).authorization).toBe("Bearer test-key");
    const body = JSON.parse(init!.body as string);
    expect(body).toMatchObject({ from: config.from, to: ["ana@example.com"], subject: "Your LLM cost report: $39,528 a year to save" });
    expect(body.text).toContain(url);
    expect(body.html).toContain(`href="${url}"`);
  });

  it("stays off without a key or a sender", async () => {
    const fetch = replying(200);
    expect(await sendReportEmail(report, url, { from: config.from }, fetch)).toBe(false);
    expect(await sendReportEmail(report, url, { apiKey: config.apiKey }, fetch)).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("says it wasn't sent when Resend refuses or can't be reached, instead of failing the lead", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendReportEmail(report, url, config, replying(403))).toBe(false);
    const down = vi.fn(async () => Promise.reject(new TypeError("fetch failed"))) as unknown as typeof fetch;
    expect(await sendReportEmail(report, url, config, down)).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain(report.email);
    log.mockRestore();
  });

  it("doesn't promise savings on a bill that is already fine", () => {
    const mail = reportEmail({ ...report, currentMonthlyUsd: 12, monthlySavingsUsd: 3 }, url);
    expect(mail.subject).toBe("Your LLM cost report: already efficient");
    expect(mail.text).toMatch(/nothing is worth changing/);
  });
});
