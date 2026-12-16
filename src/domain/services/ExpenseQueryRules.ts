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

/** Label shown to the model and the user, mapped to the category id. */
export function categoryLabels(categories: CategoryNode[]): Map<string, string> {
  const nameById = new Map(categories.map((c) => [c.id, c.name]));
  const isShared = (name: string) => categories.filter((c) => c.name === name).length > 1;

  return new Map(
    categories.map((c) => {
      const parent = c.parentId ? nameById.get(c.parentId) : undefined;
      return [parent && isShared(c.name) ? `${parent} > ${c.name}` : c.name, c.id];
    }),
  );
}

export function categoryWithDescendants(id: string, categories: CategoryNode[]): Set<string> {
  const ids = new Set([id]);
  // A Set iterates over the items added while it is being walked, so this covers every level.
  for (const current of ids) {
    for (const c of categories) {
      if (c.parentId === current) ids.add(c.id);
    }
  }
  return ids;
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
