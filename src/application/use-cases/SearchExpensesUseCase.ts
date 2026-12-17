import { AssistantUnavailableError } from "../../domain/errors";
import type { ICategoryRepository } from "../../domain/repositories/ICategoryRepository";
import type {
  CreditCardPurchaseWithInstallments,
  ICreditCardPurchaseRepository,
} from "../../domain/repositories/ICreditCardPurchaseRepository";
import type { IDescriptionPicker } from "../../domain/repositories/IDescriptionPicker";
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
import { applyPicks, candidateKeys, rowKey } from "../../domain/services/RowPicking";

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
  /** What the model did when asked to choose the rows; null when it was not asked. */
  assistant: "picked" | "nothing" | "unavailable" | null;
};

const RELATED_DESCRIPTIONS = 5;
/** The model cannot pick what it is not given, so it gets a wider net. */
const DESCRIPTIONS_TO_PICK_FROM = 20;
const NONE = { rows: [], recurring: [], rank: [] as string[], unavailable: false };

type Deps = {
  category: ICategoryRepository;
  person: IPersonRepository;
  transaction: ITransactionHistory;
  creditCardPurchase: ICreditCardPurchaseRepository;
  creditCardRefund: IRefundHistory;
  recurring: IRecurringTransactionRepository;
  embedder?: IEmbedder;
  picker?: IDescriptionPicker;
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
  limit: number,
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
    const rank = closestDescriptions(query, descriptions, vectors, limit);
    const close = new Set(rank);
    const isClose = (row: SearchRow) => close.has(row.description);
    return {
      rows: others.rows.filter(isClose),
      recurring: others.recurring.filter(isClose),
      rank,
      unavailable: false,
    };
  } catch (error) {
    if (!(error instanceof AssistantUnavailableError)) throw error;
    return { ...NONE, unavailable: true };
  }
}

type Rows = { matched: SearchRow[]; related: SearchRow[]; rank: string[] };

/** The usual rows: word matches and the closest descriptions by meaning. */
function usualRows({ matched, related, rank }: Rows) {
  const close = new Set(rank.slice(0, RELATED_DESCRIPTIONS));
  return { matched, related: related.filter((r) => close.has(r.description)) };
}

/** Asks the model to choose among the rows. Without a usable answer, they stay as usual. */
async function pickRows(
  phrase: string,
  rows: Rows,
  labels: Map<string, string>,
  picker: IDescriptionPicker,
) {
  const all = [...rows.matched, ...rows.related];
  const keys = candidateKeys(all, rows.rank);
  if (keys.length === 0) return { ...usualRows(rows), assistant: null };

  const items = keys.map((key) => {
    const { description, categoryId } = all.find((r) => rowKey(r) === key) as SearchRow;
    return { description, category: (categoryId && labels.get(categoryId)) || null };
  });
  let positions: number[];
  try {
    positions = await picker.pick(phrase, items);
  } catch (error) {
    if (!(error instanceof AssistantUnavailableError)) throw error;
    return { ...usualRows(rows), assistant: "unavailable" as const };
  }
  if (positions.length === 0) return { ...usualRows(rows), assistant: "nothing" as const };

  const picked = new Set(positions.map((i) => keys[i]));
  const usual = new Set(usualRows(rows).related.map(rowKey));
  const judged = new Set(keys);
  return {
    matched: applyPicks(rows.matched, judged, picked),
    related: applyPicks(
      rows.related.filter((r) => usual.has(rowKey(r)) || picked.has(rowKey(r))),
      judged,
      picked,
    ),
    assistant: "picked" as const,
  };
}

export async function searchExpensesUseCase(
  input: { query: string; today: { year: number; month: number }; pick?: boolean },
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
  const phrase = searchPhrase(input.query, search.words);
  const picker = input.pick ? deps.picker : undefined;
  const related = await relatedRows(
    phrase,
    otherRows(records, wanted, person?.id ?? null),
    deps.embedder,
    picker ? DESCRIPTIONS_TO_PICK_FROM : RELATED_DESCRIPTIONS,
  );

  const personNames = new Map(people.map((p) => [p.id, p.name]));
  const labels = new Map(Array.from(categoryLabels(categories), ([label, id]) => [id, label]));
  const rows = { matched: found.rows, related: related.rows, rank: related.rank };
  const shown = picker
    ? await pickRows(phrase, rows, labels, picker)
    : { ...usualRows(rows), assistant: null };
  const usual = new Set(related.rank.slice(0, RELATED_DESCRIPTIONS));

  const toResultRow = ({ personIds, categoryId, ...row }: SearchRow): SearchResultRow => ({
    ...row,
    personName: personIds.map((id) => personNames.get(id) ?? "?").join(", "),
    categoryLabel: (categoryId && labels.get(categoryId)) || null,
  });

  return {
    ...search,
    personName: person?.name ?? null,
    rows: shown.matched.map(toResultRow),
    recurring: [
      ...found.recurring,
      ...related.recurring.filter((r) => usual.has(r.description)),
    ].map(toResultRow),
    related: shown.related.map(toResultRow),
    relatedUnavailable: related.unavailable,
    assistant: shown.assistant,
  };
}
