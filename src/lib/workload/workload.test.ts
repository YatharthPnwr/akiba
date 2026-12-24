import { describe, expect, it } from "vitest";
import { parseWorkload } from "@/lib/engine/schema";
import { LIMITS } from "@/lib/engine/schema";
import {
  formatCount,
  formatPercent,
  parseCount,
  parseOptionalPercent,
  parsePercent,
} from "./fields";
import { newLine, STARTER_WORKLOAD } from "./lines";
import { loadWorkload, saveWorkload, STORAGE_KEY } from "./storage";
import { createWorkloadStore } from "./store";

/** In-memory stand-in for localStorage. */
function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    data,
  };
}

describe("parseCount", () => {
  it("accepts whole numbers with separators", () => {
    expect(parseCount("50,000", 0, 100_000)).toEqual({ ok: true, value: 50_000 });
    expect(parseCount(" 1 000 ", 0, 100_000)).toEqual({ ok: true, value: 1_000 });
  });

  it("rejects empty, decimal, negative and text input", () => {
    for (const text of ["", "10.5", "-3", "50k", "abc"]) {
      expect(parseCount(text, 0, 100_000).ok, text).toBe(false);
    }
  });

  it("enforces the bounds with readable messages", () => {
    expect(parseCount("0", 1, 10)).toEqual({ ok: false, message: "Must be at least 1." });
    expect(parseCount("2000001", 1, 2_000_000)).toEqual({
      ok: false,
      message: "Must be at most 2,000,000.",
    });
  });
});

describe("parsePercent", () => {
  it("turns a percentage into a share", () => {
    expect(parsePercent("60")).toEqual({ ok: true, value: 0.6 });
    expect(parsePercent("12.5%")).toEqual({ ok: true, value: 0.125 });
    expect(parsePercent("0")).toEqual({ ok: true, value: 0 });
  });

  it("rejects values outside 0 to 100", () => {
    expect(parsePercent("101").ok).toBe(false);
    expect(parsePercent("-5").ok).toBe(false);
    expect(parsePercent("").ok).toBe(false);
  });

  it("treats an empty optional field as not set", () => {
    expect(parseOptionalPercent("  ")).toEqual({ ok: true, value: undefined });
    expect(parseOptionalPercent("40")).toEqual({ ok: true, value: 0.4 });
  });

  it("formats shares back without float noise", () => {
    expect(formatPercent(0.6)).toBe("60");
    expect(formatPercent(0.07)).toBe("7");
    expect(formatPercent(0.125)).toBe("12.5");
    expect(formatPercent(undefined)).toBe("");
    expect(formatCount(1_500_000)).toBe("1,500,000");
  });
});

describe("starter lines", () => {
  it("pass the workload schema", () => {
    expect(parseWorkload(STARTER_WORKLOAD).ok).toBe(true);
    expect(parseWorkload([newLine("line-2")]).ok).toBe(true);
  });

  it("fit the form's own limits", () => {
    const line = newLine("x");
    expect(line.requestsPerMonth).toBeLessThanOrEqual(LIMITS.requestsPerMonth);
    expect(line.inputTokens).toBeLessThanOrEqual(LIMITS.inputTokens);
  });
});

describe("loadWorkload / saveWorkload", () => {
  it("shows the example on a first visit", () => {
    expect(loadWorkload(memoryStorage()).status).toBe("starter");
    expect(loadWorkload(null)).toEqual({ lines: [...STARTER_WORKLOAD], status: "starter" });
  });

  it("round-trips a saved workload", () => {
    const storage = memoryStorage();
    const lines = [newLine("a"), { ...newLine("b"), easyShare: 0.5, label: "Invoices" }];
    expect(saveWorkload(storage, lines)).toBe(true);
    expect(loadWorkload(storage)).toEqual({ lines, status: "saved" });
  });

  it("ignores corrupt or invalid saved data instead of crashing", () => {
    const corrupt = memoryStorage({ [STORAGE_KEY]: "{not json" });
    expect(loadWorkload(corrupt).status).toBe("reset");

    const unknownModel = memoryStorage({
      [STORAGE_KEY]: JSON.stringify([{ ...newLine("a"), modelId: "gpt-7-ultra" }]),
    });
    expect(loadWorkload(unknownModel)).toEqual({ lines: [...STARTER_WORKLOAD], status: "reset" });
  });

  it("reports failure when the browser refuses to read or save", () => {
    const refusing = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(loadWorkload(refusing).status).toBe("starter");
    expect(saveWorkload(refusing, [newLine("a")])).toBe(false);
    expect(saveWorkload(null, [newLine("a")])).toBe(false);
  });
});

describe("workload store", () => {
  function fakeStorage(refuse = false) {
    const data = new Map<string, string>();
    return {
      data,
      storage: {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => {
          if (refuse) throw new Error("QuotaExceededError");
          data.set(k, v);
        },
      } as unknown as Storage,
    };
  }

  it("renders the example on the server, whatever the browser has saved", () => {
    const store = createWorkloadStore(() => null);
    expect(store.getServerSnapshot().status).toBe("starter");
    expect(store.getServerSnapshot()).toBe(store.getServerSnapshot()); // React needs a stable object.
  });

  it("saves a change, tells subscribers and finds it again on the next load", () => {
    const { storage } = fakeStorage();
    const store = createWorkloadStore(() => storage);
    let calls = 0;
    const stop = store.subscribe(() => calls++);
    const line = { ...STARTER_WORKLOAD[0], label: "Renamed" };
    store.set([line]);
    stop();
    store.set([line]);
    expect(calls).toBe(1);
    expect(store.getSnapshot()).toMatchObject({ status: "saved", persisted: true });
    expect(createWorkloadStore(() => storage).getSnapshot().lines[0].label).toBe("Renamed");
  });

  it("keeps working when the browser refuses to save, and says so", () => {
    const store = createWorkloadStore(() => fakeStorage(true).storage);
    store.set([{ ...STARTER_WORKLOAD[0], label: "Unsaved" }]);
    expect(store.getSnapshot()).toMatchObject({ persisted: false });
    expect(store.getSnapshot().lines[0].label).toBe("Unsaved");
  });
});
