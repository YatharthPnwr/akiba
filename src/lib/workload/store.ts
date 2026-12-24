import type { WorkloadLine } from "@/lib/engine/types";
import { STARTER_WORKLOAD } from "./lines";
import { browserStorage, loadWorkload, saveWorkload, type LoadStatus } from "./storage";

export interface WorkloadSnapshot {
  lines: readonly WorkloadLine[];
  status: LoadStatus;
  /** False when the browser refused the last save (private mode, full quota). */
  persisted: boolean;
}

/** What the server renders: the example, exactly as a first-time visitor sees it. */
const SERVER_SNAPSHOT: WorkloadSnapshot = { lines: STARTER_WORKLOAD, status: "starter", persisted: true };

/**
 * The workload, kept in this browser's localStorage, in the shape React's
 * useSyncExternalStore wants. The page can then be rendered on the server with
 * the example and switch to saved lines after hydration, with no skeleton.
 */
export function createWorkloadStore(storage: () => Storage | null) {
  let snapshot: WorkloadSnapshot | null = null;
  const listeners = new Set<() => void>();

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot(): WorkloadSnapshot {
      snapshot ??= { ...loadWorkload(storage()), persisted: true };
      return snapshot;
    },
    getServerSnapshot: () => SERVER_SNAPSHOT,
    set(lines: readonly WorkloadLine[]) {
      snapshot = { lines, status: "saved", persisted: saveWorkload(storage(), lines) };
      for (const listener of listeners) listener();
    },
  };
}

export const workloadStore = createWorkloadStore(browserStorage);
