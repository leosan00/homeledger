export type BillSortKey = "date" | "amount";
export type BillSortDir = "asc" | "desc";

/** What filtering and sorting need from a bill row. `value` is negative for refunds. */
export type BillRowLike = { key: string; description: string; dateIso: string; value: number };

export type BillRowQuery = {
  search: string;
  /** "yyyy-MM-dd", or "" for any day. */
  date: string;
  sortKey: BillSortKey;
  sortDir: BillSortDir;
};

function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Rows whose description has the search (case and accents ignored) on the chosen day, sorted. */
export function filterAndSortBillRows<T extends BillRowLike>(rows: T[], query: BillRowQuery): T[] {
  const q = fold(query.search.trim());
  const filtered = rows.filter(
    (r) =>
      (!q || fold(r.description).includes(q)) &&
      (!query.date || r.dateIso.slice(0, 10) === query.date),
  );
  const sign = query.sortDir === "asc" ? 1 : -1;
  return filtered.sort((a, b) => {
    const diff =
      query.sortKey === "amount" ? a.value - b.value : a.dateIso.localeCompare(b.dateIso);
    return diff * sign;
  });
}
