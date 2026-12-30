import { descendantIds } from "./CategoryTree";

type CategoryInput = {
  id: string;
  name: string;
  parentId: string | null;
  monthlyBudget?: number | null;
};
type TransactionInput = { type: string; amount: number; categoryId?: string | null };
type InstallmentInput = { amount: number; categoryId?: string | null };

export type CategoryLeafRow = { id: string; name: string; spent: number; received: number };

export type CategoryGroupRow = {
  id: string;
  name: string;
  spent: number;
  received: number;
  budget: number | null;
  /** Spending as a share of the budget, rounded; null without a (positive) budget. */
  usagePct: number | null;
  overBudget: boolean;
  children: CategoryLeafRow[];
};

export type BudgetSummary = { spent: number; total: number; pct: number };

type Input = {
  categories: CategoryInput[];
  transactions: TransactionInput[];
  installments: InstallmentInput[];
};

function addTo(totals: Map<string, number>, id: string | null | undefined, amount: number) {
  if (id) totals.set(id, (totals.get(id) ?? 0) + amount);
}

function sumOver(ids: string[], totals: Map<string, number>): number {
  return ids.reduce((s, id) => s + (totals.get(id) ?? 0), 0);
}

const byNamePtBr = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, "pt-BR");

type Totals = { spentBy: Map<string, number>; receivedBy: Map<string, number> };

/** Month amounts by category: outflow (expenses, investment contributions, installments) and income. */
function totalsByCategory(
  transactions: TransactionInput[],
  installments: InstallmentInput[],
): Totals {
  const spentBy = new Map<string, number>();
  const receivedBy = new Map<string, number>();
  for (const t of transactions) {
    if (t.type === "EXPENSE" || t.type === "INVESTMENT") addTo(spentBy, t.categoryId, t.amount);
    else if (t.type === "INCOME") addTo(receivedBy, t.categoryId, t.amount);
  }
  for (const i of installments) addTo(spentBy, i.categoryId, i.amount);
  return { spentBy, receivedBy };
}

/** Outflow and income of a category together with all of its descendants. */
function subtreeTotals(id: string, categories: CategoryInput[], totals: Totals) {
  const ids = descendantIds(id, categories);
  return { spent: sumOver(ids, totals.spentBy), received: sumOver(ids, totals.receivedBy) };
}

function toGroupRow(
  group: CategoryInput,
  categories: CategoryInput[],
  totals: Totals,
): CategoryGroupRow {
  const children = categories
    .filter((c) => c.parentId === group.id)
    .map((c) => ({ id: c.id, name: c.name, ...subtreeTotals(c.id, categories, totals) }))
    .sort((a, b) => b.spent - a.spent || b.received - a.received || byNamePtBr(a, b));
  const { spent, received } = subtreeTotals(group.id, categories, totals);
  const budget = group.monthlyBudget ?? null;
  return {
    id: group.id,
    name: group.name,
    spent,
    received,
    budget,
    usagePct: budget && budget > 0 ? Math.round((spent / budget) * 100) : null,
    overBudget: budget !== null && spent > budget,
    children,
  };
}

/** Spending against budget over the groups that have one; null when none has. */
function summarizeBudget(groups: CategoryGroupRow[]): BudgetSummary | null {
  const budgeted = groups.filter((g) => g.budget !== null);
  if (budgeted.length === 0) return null;
  const total = budgeted.reduce((s, g) => s + (g.budget ?? 0), 0);
  const spent = budgeted.reduce((s, g) => s + g.spent, 0);
  return { spent, total, pct: total > 0 ? Math.round((spent / total) * 100) : 0 };
}

/**
 * One row per category group with the month's outflow (expenses, investment contributions and
 * card installments; its own and every descendant's), income kept apart, and use of the optional
 * monthly budget. Each subcategory row also counts its own descendants.
 */
export function buildCategoryGroups({ categories, transactions, installments }: Input): {
  groups: CategoryGroupRow[];
  budget: BudgetSummary | null;
} {
  const totals = totalsByCategory(transactions, installments);
  const groups = categories
    .filter((c) => c.parentId === null)
    .map((group) => toGroupRow(group, categories, totals))
    .sort((a, b) => b.spent - a.spent || byNamePtBr(a, b));
  return { groups, budget: summarizeBudget(groups) };
}
