import { categoryLabeler } from "@/components/dashboard/monthData";
import { PAYMENT_LABELS } from "@/components/monthly-view/transactionTableFilters";

type PersonInput = { id: string; name: string; createdAt: string };
export type MonthTransaction = {
  type: string;
  amount: number;
  personId: string;
  categoryId?: string | null;
  paymentMethod?: string | null;
};
export type MonthInstallment = {
  amount: number;
  personId: string;
  categoryId?: string | null;
  creditCardId?: string | null;
};
type Category = { id: string; name: string; parentId: string | null };
type CardRef = { id: string; name: string };

export type SpendingSummary = {
  spent: number;
  /** Share of the household's spending, 0–100. */
  sharePct: number;
  topCategory: string | null;
  /** Up to two payment sources (card names or payment methods), largest first. */
  payments: string[];
};

export type PersonSummary = SpendingSummary & PersonInput;

type Input = {
  people: PersonInput[];
  transactions: MonthTransaction[];
  installments: MonthInstallment[];
  categories: Category[];
  cards: CardRef[];
};

type Expense = { amount: number; personId: string; category: string; payment: string | null };

const MAX_PAYMENTS = 2;

export type MonthView = { transactions: MonthTransaction[]; installments: MonthInstallment[] };

/**
 * The entries of several months put together, or null when any month failed to load: a sum
 * missing a month would look plausible while understating the spending.
 */
export function combineMonthViews(views: (MonthView | null)[]): MonthView | null {
  if (views.some((view) => view === null)) return null;
  const loaded = views as MonthView[];
  return {
    transactions: loaded.flatMap((view) => view.transactions),
    installments: loaded.flatMap((view) => view.installments),
  };
}

function largestKeys(totals: Map<string, number>, limit: number): string[] {
  return Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key]) => key);
}

function addTo(totals: Map<string, number>, key: string, amount: number) {
  totals.set(key, (totals.get(key) ?? 0) + amount);
}

function summarize(expenses: Expense[], householdTotal: number): SpendingSummary {
  const byCategory = new Map<string, number>();
  const byPayment = new Map<string, number>();
  let spent = 0;
  for (const e of expenses) {
    spent += e.amount;
    addTo(byCategory, e.category, e.amount);
    if (e.payment) addTo(byPayment, e.payment, e.amount);
  }
  return {
    spent,
    sharePct: householdTotal > 0 ? (spent / householdTotal) * 100 : 0,
    topCategory: largestKeys(byCategory, 1)[0] ?? null,
    payments: largestKeys(byPayment, MAX_PAYMENTS),
  };
}

/**
 * The Pessoas screen's figures for one month: the household's spending and each person's,
 * with their share, largest category and main payment sources. Expenses follow the dashboard:
 * EXPENSE transactions plus every credit card installment.
 */
export function buildPersonSummaries({
  people,
  transactions,
  installments,
  categories,
  cards,
}: Input): { household: SpendingSummary; people: PersonSummary[] } {
  const labelFor = categoryLabeler(categories);
  const cardName = new Map(cards.map((c) => [c.id, c.name]));

  const expenses: Expense[] = [
    ...transactions
      .filter((t) => t.type === "EXPENSE")
      .map((t) => ({
        amount: t.amount,
        personId: t.personId,
        category: labelFor(t.categoryId),
        payment: (t.paymentMethod && PAYMENT_LABELS[t.paymentMethod]) || null,
      })),
    ...installments.map((i) => ({
      amount: i.amount,
      personId: i.personId,
      category: labelFor(i.categoryId),
      payment: (i.creditCardId && cardName.get(i.creditCardId)) || null,
    })),
  ];

  const household = summarize(expenses, 0);
  household.sharePct = household.spent > 0 ? 100 : 0;

  const rows = people
    .map((person) => ({
      ...person,
      ...summarize(
        expenses.filter((e) => e.personId === person.id),
        household.spent,
      ),
    }))
    .sort((a, b) => b.spent - a.spent);

  return { household, people: rows };
}
