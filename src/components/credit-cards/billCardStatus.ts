import { isCardFullyPaid } from "./BillView.helpers";
import type { BillCardRules } from "./BillView.types";

export type { BillCardRules };

export type BillStatus = "open" | "paid";

/** Paid when every installment is paid; open otherwise. */
export function billStatus(installments: { isPaid: boolean }[]): BillStatus {
  return isCardFullyPaid(installments) ? "paid" : "open";
}

function day(value: number): string {
  return `dia ${String(value).padStart(2, "0")}`;
}

/**
 * Second line of a card's header: "fecha dia 28 · vence dia 05". The days are informational, as
 * the card has them; a missing one is left out.
 */
export function billDatesLine(card: BillCardRules): string {
  const parts: string[] = [];
  if (card.closureDay != null) parts.push(`fecha ${day(card.closureDay)}`);
  if (card.dueDayOfMonth != null) parts.push(`vence ${day(card.dueDayOfMonth)}`);
  return parts.join(" · ");
}
