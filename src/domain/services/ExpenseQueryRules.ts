import type { ExpenseQuery } from "../entities/ExpenseQuery";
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
