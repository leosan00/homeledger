import type { ICategoryRepository } from "../../domain/repositories/ICategoryRepository";
import type {
  CreditCardPurchaseWithInstallments,
  ICreditCardPurchaseRepository,
} from "../../domain/repositories/ICreditCardPurchaseRepository";
import type {
  IRefundHistory,
  ITransactionHistory,
} from "../../domain/repositories/IExpenseHistory";
import type { IPersonRepository } from "../../domain/repositories/IPersonRepository";
import type { IRecurringTransactionRepository } from "../../domain/repositories/IRecurringTransactionRepository";
import { categoryLabels } from "../../domain/services/ExpenseQueryRules";
import {
  readSearch,
  type Search,
  type SearchRecord,
  type SearchRow,
  searchExpenses,
} from "../../domain/services/ExpenseSearch";

export type SearchResultRow = Omit<SearchRow, "personIds" | "categoryId"> & {
  personName: string;
  categoryLabel: string | null;
};

export type SearchAnswer = Omit<Search, "person"> & {
  personName: string | null;
  rows: SearchResultRow[];
  recurring: SearchResultRow[];
};

type Deps = {
  category: ICategoryRepository;
  person: IPersonRepository;
  transaction: ITransactionHistory;
  creditCardPurchase: ICreditCardPurchaseRepository;
  creditCardRefund: IRefundHistory;
  recurring: IRecurringTransactionRepository;
};

/** What each person pays of a purchase: the sum of their installments. */
function purchaseShares(purchase: CreditCardPurchaseWithInstallments): SearchRecord["shares"] {
  const cents = new Map<string, number>();
  for (const { personId, amount } of purchase.installments) {
    cents.set(personId, (cents.get(personId) ?? 0) + Math.round(amount * 100));
  }
  if (cents.size === 0) {
    return [{ personId: purchase.personId ?? "", amount: purchase.totalAmount }];
  }
  return Array.from(cents, ([personId, sum]) => ({ personId, amount: sum / 100 }));
}

async function loadRecords(deps: Deps): Promise<SearchRecord[]> {
  const [transactions, purchases, refunds, rules] = await Promise.all([
    deps.transaction.findAllExpenses(),
    deps.creditCardPurchase.findAllPurchasesWithInstallments(),
    deps.creditCardRefund.findAll(),
    deps.recurring.findAll(),
  ]);
  const single = (item: { personId: string; amount: number }) => [
    { personId: item.personId, amount: item.amount },
  ];

  return [
    ...transactions.map((t) => ({
      kind: "expense" as const,
      description: t.description,
      date: t.date,
      categoryId: t.categoryId,
      shares: single(t),
    })),
    ...purchases.map((p) => ({
      kind: "purchase" as const,
      description: p.description,
      date: p.purchaseDate,
      categoryId: p.categoryId,
      shares: purchaseShares(p),
      totalAmount: p.totalAmount,
      installments: p.numberOfInstallments,
    })),
    ...refunds.map((r) => ({
      kind: "refund" as const,
      description: r.description,
      date: r.refundDate,
      categoryId: r.categoryId,
      shares: single(r),
    })),
    ...rules
      .filter((r) => r.type === "EXPENSE")
      .map((r) => ({
        kind: "recurring" as const,
        description: r.description,
        date: r.startDate,
        endDate: r.endDate,
        categoryId: r.categoryId,
        shares: single(r),
      })),
  ];
}

export async function searchExpensesUseCase(
  input: { query: string; today: { year: number; month: number } },
  deps: Deps,
): Promise<SearchAnswer> {
  const [categories, people, records] = await Promise.all([
    deps.category.findAll(),
    deps.person.findAll(),
    loadRecords(deps),
  ]);
  const { person: named, ...search } = readSearch(
    input.query,
    people.map((p) => p.name),
    input.today,
  );
  const person = people.find((p) => p.name === named);
  const found = searchExpenses(records, { ...search, person: named }, person?.id ?? null);

  const personNames = new Map(people.map((p) => [p.id, p.name]));
  const labels = new Map(Array.from(categoryLabels(categories), ([label, id]) => [id, label]));
  const toResultRow = ({ personIds, categoryId, ...row }: SearchRow): SearchResultRow => ({
    ...row,
    personName: personIds.map((id) => personNames.get(id) ?? "?").join(", "),
    categoryLabel: (categoryId && labels.get(categoryId)) || null,
  });

  return {
    ...search,
    personName: person?.name ?? null,
    rows: found.rows.map(toResultRow),
    recurring: found.recurring.map(toResultRow),
  };
}
