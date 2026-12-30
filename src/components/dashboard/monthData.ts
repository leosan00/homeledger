type MonthTransaction = {
  type: string;
  amount: number;
  categoryId?: string | null;
  personId?: string | null;
};
type MonthInstallment = { amount: number; categoryId?: string | null; personId?: string | null };
type Category = { id: string; name: string; parentId: string | null };

export type MonthTotals = { income: number; expenses: number; balance: number };

/** Income, expenses (installments included) and balance of one month's view. */
export function computeMonthTotals(
  transactions: MonthTransaction[],
  installments: MonthInstallment[] = [],
): MonthTotals {
  const sum = (type: string) =>
    transactions.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);
  const income = sum("INCOME");
  const expenses = sum("EXPENSE") + installments.reduce((s, i) => s + i.amount, 0);
  return { income, expenses, balance: income - expenses };
}

/** `byPerson` holds only amounts with a person; the rest is unassigned. */
export type CategoryShare = {
  name: string;
  value: number;
  pct: number;
  byPerson: Record<string, number>;
};

type Group = { name: string; value: number; byPerson: Record<string, number> };

function addTo(group: Group, amount: number, personId?: string | null) {
  group.value += amount;
  if (personId) group.byPerson[personId] = (group.byPerson[personId] ?? 0) + amount;
}

function mergeInto(target: Group, source: Group) {
  target.value += source.value;
  for (const [id, amount] of Object.entries(source.byPerson)) {
    target.byPerson[id] = (target.byPerson[id] ?? 0) + amount;
  }
}

/** Maps a category id to the label the month views show ("Sem categoria" when there is none). */
export function categoryLabeler(categories: Category[]) {
  const nameById = new Map(categories.map((c) => [c.id, c.name]));
  return (categoryId?: string | null) =>
    categoryId ? (nameById.get(categoryId) ?? "Outro") : "Sem categoria";
}

/** Month expenses grouped by category, largest first; categories past `topN` become "Outros". */
export function buildCategoryBreakdown(
  transactions: MonthTransaction[],
  installments: MonthInstallment[],
  categories: Category[],
  topN = 7,
): CategoryShare[] {
  const labelFor = categoryLabeler(categories);

  const grouped = new Map<string, Group>();
  const add = (label: string, amount: number, personId?: string | null) => {
    let group = grouped.get(label);
    if (!group) {
      group = { name: label, value: 0, byPerson: {} };
      grouped.set(label, group);
    }
    addTo(group, amount, personId);
  };
  for (const t of transactions) {
    if (t.type === "EXPENSE") add(labelFor(t.categoryId), t.amount, t.personId);
  }
  for (const i of installments) add(labelFor(i.categoryId), i.amount, i.personId);

  const sorted = Array.from(grouped.values()).sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, topN);
  const rest = sorted.slice(topN);
  if (rest.length > 0) {
    // A user category may itself be called "Outros": fold into it rather than list it twice.
    let others = top.find((e) => e.name === "Outros");
    if (!others) {
      others = { name: "Outros", value: 0, byPerson: {} };
      top.push(others);
    }
    for (const e of rest) mergeInto(others, e);
  }

  const total = top.reduce((s, e) => s + e.value, 0);
  return top.map((e) => ({ ...e, pct: total > 0 ? (e.value / total) * 100 : 0 }));
}
