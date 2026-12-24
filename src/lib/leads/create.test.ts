import { describe, expect, it, vi } from "vitest";
import { STARTER_WORKLOAD } from "@/lib/workload/lines";
import { createLead, type InsertLead } from "./create";

const lines = [...STARTER_WORKLOAD];
const contact = { email: "Ana@Example.com", company: "Acme", wantsCall: true, wantsPriceAlerts: false };

function deps() {
  return { insertReport: vi.fn(async () => {}), insertLead: vi.fn<InsertLead>(async () => {}) };
}

describe("createLead", () => {
  it("saves the report and a lead whose numbers come from the server's engine run", async () => {
    const { insertReport, insertLead } = deps();
    // A forged savings figure in the body is ignored.
    const out = await createLead({ ...contact, lines, monthlySavingsUsd: 9e9 }, insertReport, insertLead, () => "abcdefghijkl");
    expect(out).toEqual({ ok: false, issues: expect.any(Array) });

    const ok = await createLead({ ...contact, lines }, insertReport, insertLead, () => "abcdefghijkl");
    expect(ok).toEqual({ ok: true, slug: "abcdefghijkl" });
    const lead = insertLead.mock.calls[0][0];
    expect(lead).toMatchObject({ reportSlug: "abcdefghijkl", email: "ana@example.com", company: "Acme", role: null });
    expect(lead.currentMonthlyUsd).toBe(300);
    expect(insertReport).toHaveBeenCalledOnce();
  });

  it("rejects a bad email or a request for nothing, and stores nothing", async () => {
    const { insertReport, insertLead } = deps();
    const bad = await createLead({ ...contact, email: "not-an-email", lines }, insertReport, insertLead);
    expect(bad.ok).toBe(false);
    const nothing = await createLead({ ...contact, wantsCall: false, lines }, insertReport, insertLead);
    expect(nothing.ok).toBe(false);
    expect(insertReport).not.toHaveBeenCalled();
    expect(insertLead).not.toHaveBeenCalled();
  });

  it("stores the optional spend band and rejects one that isn't on the list", async () => {
    const { insertReport, insertLead } = deps();
    const ok = await createLead({ ...contact, spendBand: "10k_50k", lines }, insertReport, insertLead);
    expect(ok.ok).toBe(true);
    expect(insertLead.mock.calls[0][0].spendBand).toBe("10k_50k");
    const bad = await createLead({ ...contact, spendBand: "a million", lines }, insertReport, insertLead);
    expect(bad.ok).toBe(false);
    expect(insertLead).toHaveBeenCalledOnce();
  });

  it("pretends to accept a bot that filled the honeypot", async () => {
    const { insertReport, insertLead } = deps();
    const out = await createLead({ ...contact, website: "http://spam", lines }, insertReport, insertLead);
    expect(out.ok).toBe(true);
    expect(insertLead).not.toHaveBeenCalled();
  });
});
