import { useState } from "react";

/** Tracks which number fields hold text that isn't a valid number yet, as "lineId.field". */
export function useInvalidFields() {
  const [invalid, setInvalid] = useState<ReadonlySet<string>>(() => new Set());

  return {
    count: invalid.size,
    setValidity(lineId: string, field: string, valid: boolean) {
      setInvalid((prev) => {
        const next = new Set(prev);
        if (valid) next.delete(`${lineId}.${field}`);
        else next.add(`${lineId}.${field}`);
        return next;
      });
    },
    forgetLine(lineId: string) {
      setInvalid((prev) => new Set([...prev].filter((key) => !key.startsWith(`${lineId}.`))));
    },
    reset() {
      setInvalid(new Set());
    },
  };
}
