import { AssistantUnavailableError } from "../../domain/errors";
import type { ICategoryRepository } from "../../domain/repositories/ICategoryRepository";
import type {
  CreditCardPurchaseWithInstallments,
  ICreditCardPurchaseRepository,
} from "../../domain/repositories/ICreditCardPurchaseRepository";
import type { IEmbedder } from "../../domain/repositories/IEmbedder";
import type {
  IRefundHistory,
  ITransactionHistory,
} from "../../domain/repositories/IExpenseHistory";
import type { IPersonRepository } from "../../domain/repositories/IPersonRepository";
import type { IRecurringTransactionRepository } from "../../domain/repositories/IRecurringTransactionRepository";
import { categoryLabels } from "../../domain/services/ExpenseQueryRules";
import {
  otherRows,
  readSearch,
  type Search,
  type SearchRecord,
  type SearchRow,
  searchExpenses,
  searchPhrase,
} from "../../domain/services/ExpenseSearch";
import {
  closestDescriptions,
  descriptionText,
  queryText,
} from "../../domain/services/RelatedDescriptions";

export type SearchResultRow = Omit<SearchRow, "personIds" | "categoryId"> & {
  personName: string;
  categoryLabel: string | null;
};

export type SearchAnswer = Omit<Search, "person"> & {
  personName: string | null;
  rows: SearchResultRow[];
  recurring: SearchResultRow[];
  /** Rows without the words that may mean the same. */
  related: SearchResultRow[];
  relatedUnavailable: boolean;
};

const RELATED_DESCRIPTIONS = 5;
const NONE = { rows: [], recurring: [], unavailable: false };

type Deps = {
  category: ICategoryRepository;
  person: IPersonRepository;
  transaction: ITransactionHistory;
  creditCardPurchase: ICreditCardPurchaseRepository;
  creditCardRefund: IRefundHistory;
  recurring: IRecurringTransactionRepository;
  embedder?: IEmbedder;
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

/** The rows whose descriptions are closest in meaning to what was searched. */
async function relatedRows(
  phrase: string,
  others: { rows: SearchRow[]; recurring: SearchRow[] },
  embedder: IEmbedder | undefined,
) {
  const descriptions = Array.from(
    new Set([...others.rows, ...others.recurring].map((r) => r.description)),
  );
  if (!embedder || descriptions.length === 0) return NONE;

  try {
    const [query, ...vectors] = await embedder.embed([
      queryText(phrase),
      ...descriptions.map(descriptionText),
    ]);
    const close = new Set(closestDescriptions(query, descriptions, vectors, RELATED_DESCRIPTIONS));
    const isClose = (row: SearchRow) => close.has(row.description);
    return {
      rows: others.rows.filter(isClose),
      recurring: others.recurring.filter(isClose),
      unavailable: false,
    };
  } catch (error) {
    if (!(error instanceof AssistantUnavailableError)) throw error;
    return { ...NONE, unavailable: true };
  }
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
  const wanted = { ...search, person: named };
  const found = searchExpenses(records, wanted, person?.id ?? null);
  const related = await relatedRows(
    searchPhrase(input.query, search.words),
    otherRows(records, wanted, person?.id ?? null),
    deps.embedder,
  );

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
    recurring: [...found.recurring, ...related.recurring].map(toResultRow),
    related: related.rows.map(toResultRow),
    relatedUnavailable: related.unavailable,
  };
}
