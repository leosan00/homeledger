import { type BillingMonth, validateBillingMonth } from "../../domain/services/InstallmentPurchase";

/**
 * The bill a card purchase or refund lands on. It is always picked by the user: cards keep their
 * closing and due days for information only, so there is no rule to fall back on.
 */
export function resolveBillingMonth(billingMonth: BillingMonth | undefined): BillingMonth {
  if (!billingMonth) throw new Error("Billing month is required");
  validateBillingMonth(billingMonth);
  return billingMonth;
}
