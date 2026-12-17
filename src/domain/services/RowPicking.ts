import type { SearchRow } from "./ExpenseSearch";

/** A longer list makes the prompt slow and a small model careless. */
const MOST_ITEMS = 40;

export const rowKey = (row: SearchRow) => `${row.description}\n${row.categoryId ?? ""}`;

/** What the model is asked about: word matches first, then the closest in meaning. */
export function candidateKeys(rows: SearchRow[], rank: string[]): string[] {
  const position = (row: SearchRow) => rank.indexOf(row.description);
  const ordered = [...rows].sort((a, b) => position(a) - position(b));

  return Array.from(new Set(ordered.map(rowKey))).slice(0, MOST_ITEMS);
}

export function applyPicks(rows: SearchRow[], judged: Set<string>, picked: Set<string>) {
  return rows.map((row) =>
    judged.has(rowKey(row)) ? { ...row, matchesAll: picked.has(rowKey(row)) } : row,
  );
}
