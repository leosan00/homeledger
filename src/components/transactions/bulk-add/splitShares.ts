import { rebalanceSplits, type SplitRow, toCents } from "../unifiedTransactionForm/billing";

/** The part of a bulk row a split reads; kept structural so `types.ts` can import this file. */
type SharedRow = { personId: string; amount: string; splits: SplitRow[] | null };

/** A card purchase shared between people. `null` is not split; the shares follow `amount`. */
type SplitPatch = { splits: SplitRow[] | null };

function share(row: SharedRow, splits: SplitRow[]): SplitPatch {
  return { splits: rebalanceSplits(splits, toCents(row.amount)) };
}

function newShare(personId: string): SplitRow {
  return { personId, amount: "0,00", edited: false };
}

/** Starts with the row's person; in a household of two, the other one is the only choice left. */
export function startSplit(row: SharedRow, people: { id: string }[]): SplitPatch {
  if (!row.personId) return { splits: [] };
  const others = people.filter((p) => p.id !== row.personId);
  const ids = [row.personId, ...(others.length === 1 ? [others[0].id] : [])];
  return share(row, ids.map(newShare));
}

export function addSplit(row: SharedRow, personId: string): SplitPatch {
  return share(row, [...(row.splits ?? []), newShare(personId)]);
}

export function removeSplit(row: SharedRow, index: number): SplitPatch {
  return share(
    row,
    (row.splits ?? []).filter((_, i) => i !== index),
  );
}

export function setSplitShare(row: SharedRow, index: number, amount: string): SplitPatch {
  return share(
    row,
    (row.splits ?? []).map((s, i) => (i === index ? { ...s, amount, edited: true } : s)),
  );
}

/** What a new total does to the shares: typed ones stay, the others share what is left. */
export function resplit(row: SharedRow, amount: string): Partial<SplitPatch> {
  return row.splits ? share({ ...row, amount }, row.splits) : {};
}

export function splitRemainingCents(row: SharedRow): number {
  const allocated = (row.splits ?? []).reduce((sum, s) => sum + toCents(s.amount), 0);
  return toCents(row.amount) - allocated;
}

export function validateSplit(row: SharedRow): string | null {
  const splits = row.splits ?? [];
  if (splits.length < 2) return "Selecione ao menos 2 pessoas para dividir.";
  if (splits.some((s) => toCents(s.amount) <= 0)) {
    return "Cada pessoa precisa de um valor maior que zero.";
  }
  if (splitRemainingCents(row) !== 0) return "A soma das partes precisa ser igual ao valor total.";
  return null;
}
