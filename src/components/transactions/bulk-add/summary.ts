import { toCents } from "../unifiedTransactionForm/billing";
import { type BulkRow, isBlankRow } from "./types";

export type Totals = { count: number; expenseCents: number; incomeCents: number };

/** Rows that still have something to send: not saved yet and not an untouched starter row. */
export function pendingRows(rows: BulkRow[]): BulkRow[] {
  return rows.filter((row) => row.status !== "success" && !isBlankRow(row));
}

/** A card purchase counts as spending for its total, however many installments it is split in. */
export function summarize(rows: BulkRow[]): Totals {
  const totals: Totals = { count: 0, expenseCents: 0, incomeCents: 0 };
  for (const row of pendingRows(rows)) {
    totals.count += 1;
    if (row.type === "income") totals.incomeCents += toCents(row.amount);
    else totals.expenseCents += toCents(row.amount);
  }
  return totals;
}
