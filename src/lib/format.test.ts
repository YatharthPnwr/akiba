import { describe, expect, it } from "vitest";
import { formatUsd, formatUsdWhole } from "./format";

describe("formatUsd", () => {
  it("formats with thousands separators and two decimals", () => {
    expect(formatUsd(1234.5)).toBe("$1,234.50");
  });

  it("formats zero", () => {
    expect(formatUsd(0)).toBe("$0.00");
  });
});

describe("formatUsdWhole", () => {
  it("rounds to whole dollars", () => {
    expect(formatUsdWhole(1234.5)).toBe("$1,235");
    expect(formatUsdWhole(-12.4)).toBe("-$12");
  });

  it("never shows -$0 for float noise", () => {
    expect(formatUsdWhole(-1e-9)).toBe("$0");
  });
});
