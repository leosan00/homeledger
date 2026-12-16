import type { ExpenseQuery, Period } from "../entities/ExpenseQuery";
import type { InstallmentRecord } from "../repositories/ICreditCardPurchaseRepository";
import type { TransactionRecord } from "../repositories/ITransactionRepository";

type CategoryNode = { id: string; name: string; parentId: string | null };
type Month = { year: number; month: number };

export type ExpenseEntry = {
  date: Date | null;
  description: string;
  amount: number;
  personId: string;
};

/** Names from the root down to the category itself. */
function categoryPath(category: CategoryNode, byId: Map<string, CategoryNode>): string[] {
  const parent = category.parentId ? byId.get(category.parentId) : undefined;
  return parent ? [...categoryPath(parent, byId), category.name] : [category.name];
}

/** The shortest tail of the path that no other category shares, or the whole path. */
function shortestLabel(path: string[], allPaths: string[][]): string {
  const tail = (names: string[], size: number) => names.slice(-size).join(" > ");
  for (let size = 1; size < path.length; size++) {
    const label = tail(path, size);
    if (allPaths.filter((other) => tail(other, size) === label).length === 1) return label;
  }
  return path.join(" > ");
}

/** Label shown to the model and the user, mapped to the category id. */
export function categoryLabels(categories: CategoryNode[]): Map<string, string> {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const paths = categories.map((c) => categoryPath(c, byId));
  const labels = new Map<string, string>();

  categories.forEach((category, index) => {
    const base = shortestLabel(paths[index], paths);
    let label = base;
    for (let n = 2; labels.has(label); n++) label = `${base} (${n})`;
    labels.set(label, category.id);
  });
  return labels;
}

export function categoryWithDescendants(id: string, categories: CategoryNode[]): Set<string> {
  const ids = [id];
  // The array grows while it is walked, so this covers every level.
  for (const current of ids) {
    ids.push(...categories.filter((c) => c.parentId === current).map((c) => c.id));
  }
  return new Set(ids);
}

export function resolveMonth(
  query: Pick<ExpenseQuery, "month" | "year" | "relativeMonth">,
  today: Month,
): Month {
  if (query.relativeMonth === "previous") {
    return today.month === 1
      ? { year: today.year - 1, month: 12 }
      : { year: today.year, month: today.month - 1 };
  }
  if (query.relativeMonth === "current" || query.month === null) return today;

  const mostRecentYear = query.month > today.month ? today.year - 1 : today.year;
  return { year: query.year ?? mostRecentYear, month: query.month };
}

/** Adding up more months than this would be slow and hardly readable. */
const MAX_MONTHS = 36;

// A month as one number, so that ranges can cross a new year.
const toIndex = ({ year, month }: Month) => year * 12 + month - 1;
const toMonth = (index: number): Month => ({
  year: Math.floor(index / 12),
  month: (index % 12) + 1,
});

/** The latest occurrence of a month that is not in the future, unless the year is given. */
const inYear = (month: number, year: number | null, today: Month): Month => ({
  month,
  year: year ?? (month > today.month ? today.year - 1 : today.year),
});

function rangeBounds(period: Period, today: Month): { first: number; last: number } {
  const now = toIndex(today);
  switch (period.kind) {
    case "last":
      return { first: now - period.months, last: now - 1 };
    case "since":
      return { first: toIndex(inYear(period.month, period.year, today)), last: now };
    case "between": {
      const end = inYear(period.to, period.year, today);
      const year = period.from <= period.to ? end.year : end.year - 1;
      return { first: toIndex({ year, month: period.from }), last: toIndex(end) };
    }
    case "year": {
      const named = { current: today.year, previous: today.year - 1 };
      const year = typeof period.year === "number" ? period.year : named[period.year];
      return { first: toIndex({ year, month: 1 }), last: toIndex({ year, month: 12 }) };
    }
  }
}

/**
 * The months a question adds up, oldest first. A range stops at the current month, and is empty when
 * it is wholly in the future or too long.
 */
export function resolveMonths(
  query: Pick<ExpenseQuery, "month" | "year" | "relativeMonth" | "period">,
  today: Month,
): Month[] {
  if (!query.period) return [resolveMonth(query, today)];

  const { first, last } = rangeBounds(query.period, today);
  const length = Math.min(last, toIndex(today)) - first + 1;
  if (length <= 0 || length > MAX_MONTHS) return [];
  return Array.from({ length }, (_, i) => toMonth(first + i));
}

function installmentEntry(i: InstallmentRecord): ExpenseEntry {
  const count = i.numberOfInstallments ?? 1;
  const suffix = count > 1 ? ` (${i.installmentNumber}/${count})` : "";
  return {
    date: i.purchaseDate ?? null,
    description: `${i.purchaseDescription ?? "Compra no cartão"}${suffix}`,
    amount: i.amount,
    personId: i.personId,
  };
}

export function summarizeExpenses(
  view: { transactions: TransactionRecord[]; installments: InstallmentRecord[] },
  categoryIds: Set<string> | null,
): { total: number; entries: ExpenseEntry[] } {
  const wanted = (item: { categoryId: string | null }) =>
    categoryIds === null || (item.categoryId !== null && categoryIds.has(item.categoryId));

  const fromTransactions = view.transactions
    .filter((t) => t.type === "EXPENSE" && wanted(t))
    .map((t) => ({
      date: t.date,
      description: t.description,
      amount: t.amount,
      personId: t.personId,
    }));
  const fromInstallments = view.installments.filter(wanted).map(installmentEntry);

  const time = (e: ExpenseEntry) => (e.date ? new Date(e.date).getTime() : 0);
  const entries = [...fromTransactions, ...fromInstallments].sort((a, b) => time(b) - time(a));
  const cents = entries.reduce((sum, e) => sum + Math.round(e.amount * 100), 0);

  return { total: cents / 100, entries };
}
