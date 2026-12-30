import type { BillInstallmentItem } from "./BillView.types";

export function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function isCardFullyPaid(installments: Pick<BillInstallmentItem, "isPaid">[]): boolean {
  return installments.length > 0 && installments.every((i) => i.isPaid);
}

/**
 * What is still to pay on a bill: the unpaid installments minus its refunds, never below zero.
 * Installments can be paid one by one, so a bill can be partly paid.
 */
export function remainingAmount(
  installments: Pick<BillInstallmentItem, "amount" | "isPaid">[],
  refunds: { amount: number }[],
): number {
  const unpaid = installments.filter((i) => !i.isPaid).reduce((sum, i) => sum + i.amount, 0);
  const refunded = refunds.reduce((sum, r) => sum + r.amount, 0);
  return Math.max(0, Math.round((unpaid - refunded) * 100) / 100);
}
