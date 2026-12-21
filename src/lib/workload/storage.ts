import { parseWorkload } from "@/lib/engine/schema";
import type { WorkloadLine } from "@/lib/engine/types";
import { STARTER_WORKLOAD } from "./lines";

/** Bump the version if WorkloadLine changes shape, so old data is not misread. */
export const STORAGE_KEY = "akiba:workload:v1";

export type LoadStatus =
  /** Lines came back from this browser's storage. */
  | "saved"
  /** Nothing saved yet (or storage is unavailable): showing the example. */
  | "starter"
  /** Something was saved but failed validation, so it was ignored. */
  | "reset";

export interface Loaded {
  lines: WorkloadLine[];
  status: LoadStatus;
}

type Reader = Pick<Storage, "getItem">;
type Writer = Pick<Storage, "setItem">;

/**
 * Read the saved workload. Saved data is untrusted: it may be from an older
 * version or edited by hand, so it goes through the same schema as the API.
 */
export function loadWorkload(storage: Reader | null): Loaded {
  const starter = { lines: [...STARTER_WORKLOAD], status: "starter" as const };
  if (!storage) return starter;

  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return starter;
  }
  if (raw === null) return starter;

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { lines: [...STARTER_WORKLOAD], status: "reset" };
  }
  const parsed = parseWorkload(data);
  return parsed.ok
    ? { lines: parsed.lines, status: "saved" }
    : { lines: [...STARTER_WORKLOAD], status: "reset" };
}

/** Save the workload. Returns false if the browser refused (private mode, full quota). */
export function saveWorkload(storage: Writer | null, lines: readonly WorkloadLine[]): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(lines));
    return true;
  } catch {
    return false;
  }
}

/** window.localStorage, or null where reading it throws (some privacy settings). */
export function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
