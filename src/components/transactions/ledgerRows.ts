import { PAYMENT_LABELS } from "@/components/monthly-view/transactionTableFilters";
import { MONTHS_SHORT } from "@/lib/months";
import type { Category, Installment, Transaction } from "./types";

/**
 * One line of the Transações list. Transactions and card installments are different records,
 * but the page shows them as one list, so both are normalized to this shape; `source` keeps the
 * original record for the row's actions.
 */
export type LedgerRow =
  | (LedgerRowBase & { kind: "transaction"; source: Transaction })
  | (LedgerRowBase & { kind: "installment"; source: Installment });

export type LedgerDetail =
  | { kind: "recurring" }
  | { kind: "installment"; number: number; of: number | null; total: number | null }
  | null;

/** How the entry came about: a card purchase, a recurring transaction, or a one-off. */
export type LedgerOrigin = "card" | "recurring" | "single";

type LedgerRowBase = {
  key: string;
  type: Transaction["type"];
  origin: LedgerOrigin;
  /** YYYY-MM-DD; for an installment, the purchase date. Null when unknown. */
  dateIso: string | null;
  description: string;
  detail: LedgerDetail;
  categoryId: string | null;
  /** Top-level category: the list shows and filters by it. */
  categoryParentId: string | null;
  categoryLabel: string | null;
  personId: string | null;
  payment: string;
  /** Always positive; the sign comes from `type`. */
  amount: number;
};

export type LedgerSortKey = "date" | "amount";
export type LedgerSortDir = "asc" | "desc";
export type LedgerType = Transaction["type"];

/**
 * Each list filter keeps the selected values; an empty list means "any". A row passes a filter
 * when it matches any of its values, and must pass every filter.
 */
export type LedgerFilters = {
  search: string;
  types: LedgerType[];
  /** Parent category ids. */
  categoryIds: string[];
  personIds: string[];
  /** Payment labels, as shown in the list. */
  payments: string[];
  origins: LedgerOrigin[];
};

export type LedgerListFilter = Exclude<keyof LedgerFilters, "search">;

export const EMPTY_LEDGER_FILTERS: LedgerFilters = {
  search: "",
  types: [],
  categoryIds: [],
  personIds: [],
  payments: [],
  origins: [],
};

type Card = { id: string; name: string };

function toIsoDay(date: Date | string | undefined): string | null {
  if (!date) return null;
  const iso = typeof date === "string" ? date : date.toISOString();
  return iso.slice(0, 10);
}

function parentOf(categories: Category[], id: string | null | undefined): Category | null {
  if (!id) return null;
  const cat = categories.find((c) => c.id === id);
  if (!cat) return null;
  return cat.parentId ? (categories.find((c) => c.id === cat.parentId) ?? cat) : cat;
}

function categoryFields(categories: Category[], id: string | null | undefined) {
  const parent = parentOf(categories, id);
  return {
    categoryId: id ?? null,
    categoryParentId: parent?.id ?? null,
    categoryLabel: parent?.name ?? null,
  };
}

function transactionOrigin(t: Transaction): LedgerOrigin {
  if (t.isRecurring) return "recurring";
  return t.paymentMethod === "CREDIT_CARD" ? "card" : "single";
}

function fromTransaction(t: Transaction, categories: Category[]): LedgerRow {
  return {
    kind: "transaction",
    source: t,
    key: `transaction:${t.id}`,
    type: t.type,
    origin: transactionOrigin(t),
    dateIso: toIsoDay(t.date),
    description: t.description || "—",
    detail: t.isRecurring ? { kind: "recurring" } : null,
    ...categoryFields(categories, t.categoryId),
    personId: t.personId,
    payment: PAYMENT_LABELS[t.paymentMethod] ?? t.paymentMethod,
    amount: Math.abs(t.amount),
  };
}

function fromInstallment(i: Installment, categories: Category[], cards: Card[]): LedgerRow {
  const card = i.creditCardId ? cards.find((c) => c.id === i.creditCardId) : undefined;
  return {
    kind: "installment",
    source: i,
    key: `installment:${i.id}`,
    type: "EXPENSE",
    origin: "card",
    dateIso: toIsoDay(i.purchaseDate),
    description: i.purchaseDescription || "Sem descrição",
    detail: {
      kind: "installment",
      number: i.installmentNumber,
      of: i.numberOfInstallments ?? null,
      total: i.purchaseTotalAmount ?? null,
    },
    ...categoryFields(categories, i.categoryId),
    personId: i.personId ?? null,
    payment: card?.name ?? "Cartão",
    amount: Math.abs(i.amount),
  };
}

export function toLedgerRows(input: {
  transactions: Transaction[];
  installments: Installment[];
  categories: Category[];
  creditCards: Card[];
}): LedgerRow[] {
  const { transactions, installments, categories, creditCards } = input;
  return [
    ...transactions.map((t) => fromTransaction(t, categories)),
    ...installments.map((i) => fromInstallment(i, categories, creditCards)),
  ];
}

function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const AMOUNT_QUERY = /^[\d.,]+$/;

function amountDigits(amount: number): string {
  return amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 }).replace(/\./g, "");
}

function matchesSearch(row: LedgerRow, search: string): boolean {
  const query = search.trim();
  if (!query) return true;
  if (AMOUNT_QUERY.test(query)) return amountDigits(row.amount).includes(query.replace(/\./g, ""));
  const q = fold(query);
  return fold(row.description).includes(q) || fold(row.categoryLabel ?? "").includes(q);
}

function anyOf<T>(selected: T[], value: T | null): boolean {
  return selected.length === 0 || (value !== null && selected.includes(value));
}

function matchesFilters(row: LedgerRow, filters: LedgerFilters): boolean {
  return (
    anyOf(filters.types, row.type) &&
    anyOf(filters.origins, row.origin) &&
    anyOf(filters.personIds, row.personId) &&
    anyOf(filters.payments, row.payment) &&
    anyOf(filters.categoryIds, row.categoryParentId) &&
    matchesSearch(row, filters.search)
  );
}

export function filterLedgerRows(rows: LedgerRow[], filters: LedgerFilters): LedgerRow[] {
  return rows.filter((row) => matchesFilters(row, filters));
}

export function sortLedgerRows(
  rows: LedgerRow[],
  key: LedgerSortKey,
  dir: LedgerSortDir,
): LedgerRow[] {
  const sign = dir === "asc" ? 1 : -1;
  const value = (r: LedgerRow) => (key === "amount" ? r.amount : (r.dateIso ?? ""));
  return [...rows].sort((a, b) => {
    const va = value(a);
    const vb = value(b);
    if (va === vb) return 0;
    return (va < vb ? -1 : 1) * sign;
  });
}

export function ledgerTotals(rows: LedgerRow[]) {
  let income = 0;
  let expenses = 0;
  for (const r of rows) {
    if (r.type === "INCOME") income += r.amount;
    else if (r.type === "EXPENSE") expenses += r.amount;
  }
  return { income, expenses, balance: income - expenses };
}

type FacetKey = "type" | "origin" | "categoryParentId" | "personId" | "payment";

/** How many rows carry each value of a facet, in first-seen order (rows without one are skipped). */
export function facetCounts(rows: LedgerRow[], key: FacetKey): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = row[key];
    if (value === null) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}

/** "19 dez": the list is always one month, so the year is noise. */
export function shortDate(iso: string | null): string {
  if (!iso) return "—";
  const [, m, d] = iso.split("-");
  return `${d} ${MONTHS_SHORT[Number(m) - 1]}`;
}

/** Second line under a row's description. `brl` formats money (and honors privacy). */
export function describeDetail(detail: LedgerDetail, brl: (n: number) => string): string | null {
  if (!detail) return null;
  if (detail.kind === "recurring") return "recorrente";
  const of = detail.of ? ` de ${detail.of}` : "";
  const total = detail.total !== null ? ` · total ${brl(detail.total)}` : "";
  return `parcela ${detail.number}${of}${total}`;
}
