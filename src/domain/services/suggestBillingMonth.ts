/**
 * The bill ("YYYY-MM") to suggest for a card purchase from the card's closing day: a purchase on or
 * after the closing day goes to the next month's bill, an earlier one to the purchase month's. It
 * is only a suggestion the user can change; "" when there is no date or no closing day.
 */
export function suggestBillingMonth(purchaseDate: string, closureDay: number | null): string {
  if (!purchaseDate || closureDay == null) return "";
  const [year, month, day] = purchaseDate.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return "";
  const absolute = year * 12 + (month - 1) + (day >= closureDay ? 1 : 0);
  const billYear = Math.floor(absolute / 12);
  const billMonth = (absolute % 12) + 1;
  return `${billYear}-${String(billMonth).padStart(2, "0")}`;
}
