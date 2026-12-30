import { useState } from "react";
import {
  type BulkDefaults,
  type BulkRow,
  createEmptyRow,
  duplicateRow,
  withDefaults,
} from "./types";

const EDITED: Partial<BulkRow> = { status: "pending", error: undefined, isDuplicate: undefined };

/** Every row of the page and the defaults new rows start from. */
export function useBulkRows(initialDefaults: BulkDefaults) {
  const [defaults, setDefaultsState] = useState<BulkDefaults>(initialDefaults);
  const [rows, setRows] = useState<BulkRow[]>(() => [createEmptyRow(initialDefaults)]);

  function updateRow(clientId: string, patch: Partial<BulkRow>) {
    setRows((prev) => prev.map((r) => (r.clientId === clientId ? { ...r, ...patch } : r)));
  }

  function addRow(): string {
    const row = createEmptyRow(defaults);
    setRows((prev) => [...prev, row]);
    return row.clientId;
  }

  function duplicate(clientId: string): string | null {
    const source = rows.find((r) => r.clientId === clientId);
    if (!source) return null;
    const copy = duplicateRow(source);
    setRows((prev) => {
      const at = prev.findIndex((r) => r.clientId === clientId);
      return [...prev.slice(0, at + 1), copy, ...prev.slice(at + 1)];
    });
    return copy.clientId;
  }

  function setDefaults(patch: Partial<BulkDefaults>) {
    setDefaultsState((prev) => ({ ...prev, ...patch }));
    setRows((prev) => prev.map((r) => withDefaults(r, patch)));
  }

  return {
    rows,
    defaults,
    setDefaults,
    updateRow,
    editRow: (clientId: string, patch: Partial<BulkRow>) =>
      updateRow(clientId, { ...patch, ...EDITED }),
    addRow,
    duplicateRow: duplicate,
    removeRow: (clientId: string) => setRows((prev) => prev.filter((r) => r.clientId !== clientId)),
  };
}

export type BulkRows = ReturnType<typeof useBulkRows>;
