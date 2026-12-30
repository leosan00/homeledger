import { suggestBillingMonth } from "@/domain/services/suggestBillingMonth";

export type ReviewCard = { id: string; name: string; closureDay: number | null };

export type PendingItem = {
  id: string;
  personId: string;
  amount: number;
  occurredOn: string;
  /** When the Shortcut reported it. */
  createdAt: string;
  merchant: string;
  cardName: string;
  creditCardId: string | null;
  suggestedCategoryId: string | null;
};

export type ConfirmBody = {
  categoryId: string | null;
  creditCardId: string | null;
  billingMonth?: string;
  paymentMethod?: string;
};

const CARD_PREFIX = "card:";
const DEFAULT_PAYMENT_METHOD = "DEBIT_CARD";

/** Payment choices that are not a registered credit card. */
export const NON_CREDIT_OPTIONS = [
  { value: "DEBIT_CARD", label: "Débito" },
  { value: "PIX", label: "Pix" },
  { value: "CASH", label: "Dinheiro" },
] as const;

export function cardChoice(cardId: string): string {
  return `${CARD_PREFIX}${cardId}`;
}

function cardIdOf(choice: string): string | null {
  return choice.startsWith(CARD_PREFIX) ? choice.slice(CARD_PREFIX.length) : null;
}

export function initialPaymentChoice(item: PendingItem): string {
  return item.creditCardId ? cardChoice(item.creditCardId) : DEFAULT_PAYMENT_METHOD;
}

/** A card purchase always needs its bill picked; other payments have none. */
export function requiresBillingMonth(choice: string): boolean {
  return cardIdOf(choice) !== null;
}

/**
 * The bill to confirm a card purchase on: the one the user picked, else the one suggested from the
 * card's closing day for the purchase date ("" when there is none).
 */
export function pendingBillingMonth(
  choice: string,
  picked: string,
  item: PendingItem,
  cards: ReviewCard[],
): string {
  const cardId = cardIdOf(choice);
  if (cardId === null) return "";
  if (picked) return picked;
  const card = cards.find((c) => c.id === cardId);
  return suggestBillingMonth(item.occurredOn.slice(0, 10), card?.closureDay ?? null);
}

export function canConfirm(choice: string, billingMonth: string): boolean {
  return !requiresBillingMonth(choice) || billingMonth !== "";
}

export function buildConfirmBody(input: {
  choice: string;
  categoryId: string;
  billingMonth: string;
}): ConfirmBody {
  const categoryId = input.categoryId || null;
  const cardId = cardIdOf(input.choice);
  if (cardId === null) {
    return { categoryId, creditCardId: null, paymentMethod: input.choice };
  }
  return { categoryId, creditCardId: cardId, billingMonth: input.billingMonth };
}
