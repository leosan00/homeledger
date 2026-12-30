import { suggestBillingMonth } from "@/domain/services/suggestBillingMonth";
import {
  type AmountLink,
  linkFromInstallment,
  linkFromTotal,
  linkWithCount,
  type SplitRow,
} from "../unifiedTransactionForm/billing";
import { hasInvalidAmount } from "./amountValidation";
import { INCOME_PREFIX } from "./paymentOptions";
import { resplit, validateSplit } from "./splitShares";

export type BulkRowType = "expense" | "income";
export type RowStatus = "pending" | "loading" | "success" | "error";

/** What new rows start from, set in the "Valores padrão" bar. */
export type BulkDefaults = { personId: string; date: string; payment: string };

/**
 * One line of the bulk page. `payment` is a payment method ("PIX", "CASH"…) or a credit card as
 * `card:<id>`: an expense paid with a card is sent as a card purchase, in installments if asked.
 */
export type BulkRow = {
  clientId: string;
  type: BulkRowType;
  personId: string;
  date: string;
  description: string;
  categoryId: string;
  /** The total: what is submitted. For a card purchase the installment amount derives from it. */
  amount: string;
  payment: string;
  source: string;
  numberOfInstallments: string;
  installmentAmount: string;
  /** Which of the two amounts the user typed last; it stays put when the count changes. */
  lastEdited: AmountLink["lastEdited"];
  /** "YYYY-MM" bill for a card purchase; empty lets a FIXED card compute it from the date. */
  billingMonth: string;
  /** A card purchase shared between people, instead of `personId`; null when it is not split. */
  splits: SplitRow[] | null;
  status: RowStatus;
  error?: string;
  isDuplicate?: boolean;
};

const CARD_PREFIX = "card:";

export function cardPayment(cardId: string): string {
  return `${CARD_PREFIX}${cardId}`;
}

function cardIdOfPayment(payment: string): string | null {
  return payment.startsWith(CARD_PREFIX) ? payment.slice(CARD_PREFIX.length) : null;
}

/** The card a row is a purchase on, or null when it is a plain expense or an income. */
export function cardIdOf(row: BulkRow): string | null {
  return row.type === "expense" ? cardIdOfPayment(row.payment) : null;
}

export function createEmptyRow(defaults: BulkDefaults): BulkRow {
  return {
    clientId: crypto.randomUUID(),
    type: "expense",
    personId: defaults.personId,
    date: defaults.date,
    description: "",
    categoryId: "",
    amount: "",
    payment: defaults.payment,
    source: "SALARY",
    numberOfInstallments: "1",
    installmentAmount: "",
    lastEdited: "total",
    billingMonth: "",
    splits: null,
    status: "pending",
  };
}

/** An untouched starter row: nothing that makes it an entry has been typed or picked. */
export function isBlankRow(row: BulkRow): boolean {
  return !row.amount && !row.installmentAmount && !row.description && !row.categoryId;
}

const BILLING_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Closing day of each card by id, used to suggest the bill of a card row. */
export type ClosureDays = Record<string, number | null>;

/** The bill a card row goes to: the one picked, else the one suggested from the card's closing day. */
export function effectiveBillingMonth(row: BulkRow, closureDay: number | null): string {
  return row.billingMonth || suggestBillingMonth(row.date, closureDay);
}

/** A card purchase needs a bill: picked, or suggested from the card's closing day. */
export function validateBillingMonth(billingMonth: string): string | null {
  if (!billingMonth) return "Informe a fatura (mês).";
  if (!BILLING_MONTH_PATTERN.test(billingMonth)) return "Fatura inválida.";
  return null;
}

export function validateRow(row: BulkRow, closureDays: ClosureDays = {}): string | null {
  const cardId = cardIdOf(row);
  const isSplit = Boolean(cardId && row.splits);
  if (!isSplit && !row.personId) return "Selecione a pessoa.";
  if (hasInvalidAmount(row.amount)) return "Informe um valor válido.";
  if (!row.date) return "Informe a data.";
  if (!cardId) return null;
  return validateCardPurchase(row, closureDays[cardId] ?? null);
}

function validateCardPurchase(row: BulkRow, closureDay: number | null): string | null {
  const count = parseInt(row.numberOfInstallments, 10);
  if (!count || count < 1) return "Informe o número de parcelas.";
  const billError = validateBillingMonth(effectiveBillingMonth(row, closureDay));
  return billError ?? (row.splits ? validateSplit(row) : null);
}

function linkOf(row: BulkRow): AmountLink {
  return {
    amount: row.amount,
    installmentAmount: row.installmentAmount,
    numberOfInstallments: row.numberOfInstallments,
    lastEdited: row.lastEdited,
  };
}

type AmountPatch = AmountLink & { splits?: SplitRow[] | null };

/** A new total is also shared again between the people of a split. */
function amountPatch(row: BulkRow, link: AmountLink): AmountPatch {
  return { ...link, ...resplit(row, link.amount) };
}

/** The total and the per-installment amount are two views of one figure; a patch moves both. */
export function totalPatch(row: BulkRow, value: string): AmountPatch {
  return amountPatch(row, linkFromTotal(value, row.numberOfInstallments));
}

export function installmentPatch(row: BulkRow, value: string): AmountPatch {
  return amountPatch(row, linkFromInstallment(value, row.numberOfInstallments));
}

export function countPatch(row: BulkRow, value: string): AmountPatch {
  return amountPatch(row, linkWithCount(linkOf(row), value));
}

/**
 * Installments and the bill belong to one card: leaving it, or moving to another, resets them.
 * A split exists only on card purchases, so it survives a change of card but not leaving cards.
 */
export function paymentPatch(row: BulkRow, payment: string): Partial<BulkRow> {
  if (cardIdOfPayment(payment)) return { payment, billingMonth: "" };
  return {
    payment,
    ...totalPatch({ ...row, numberOfInstallments: "1" }, row.amount),
    billingMonth: "",
    splits: null,
  };
}

/** What the "Pagamento / Fonte" field shows: an expense's payment or an income's source. */
export function methodValue(row: BulkRow): string {
  return row.type === "income" ? `${INCOME_PREFIX}${row.source}` : row.payment;
}

/** Picking in "Pagamento / Fonte" also decides whether the row is an expense or an income. */
export function methodPatch(row: BulkRow, value: string): Partial<BulkRow> {
  if (!value.startsWith(INCOME_PREFIX)) return { type: "expense", ...paymentPatch(row, value) };
  return {
    type: "income",
    source: value.slice(INCOME_PREFIX.length),
    ...totalPatch({ ...row, numberOfInstallments: "1" }, row.amount),
    billingMonth: "",
    splits: null,
  };
}

/** A new row like this one, for a run of similar purchases: everything but the amount. */
export function duplicateRow(row: BulkRow): BulkRow {
  return {
    ...row,
    clientId: crypto.randomUUID(),
    amount: "",
    installmentAmount: "",
    lastEdited: "total",
    splits: row.splits?.map((s) => ({ ...s, amount: "0,00", edited: false })) ?? null,
    status: "pending",
    error: undefined,
    isDuplicate: undefined,
  };
}

/** Changed defaults reach rows nobody has typed in yet; rows with input keep what they have. */
export function withDefaults(row: BulkRow, patch: Partial<BulkDefaults>): BulkRow {
  if (!isBlankRow(row) || row.status !== "pending") return row;
  const { payment, ...rest } = patch;
  return {
    ...row,
    ...rest,
    ...(payment !== undefined ? paymentPatch(row, payment) : {}),
  };
}
