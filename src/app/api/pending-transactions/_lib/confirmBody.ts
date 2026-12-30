import { z } from "zod";
import type { ConfirmPendingTransactionInput } from "../../../../application/use-cases/ConfirmPendingTransactionUseCase";
import { parseBillingMonth } from "../../_lib/billingMonth";
import type { createRepositories } from "../../_lib/repositories";

/** What the client sends to confirm one pending purchase. */
export const ConfirmBodySchema = z.object({
  categoryId: z.string().min(1).nullable(),
  creditCardId: z.string().min(1).nullable(),
  billingMonth: z.string().nullish(),
  paymentMethod: z
    .enum(["CASH", "DEBIT_CARD", "CREDIT_CARD", "PIX", "BANK_TRANSFER", "BOLETO", "ACCOUNT_DEBIT"])
    .optional(),
});

export type ConfirmBody = z.infer<typeof ConfirmBodySchema>;

export type ConfirmFields = Omit<ConfirmPendingTransactionInput, "id" | "recordId">;

/** Turns a validated confirm body into use-case fields, or the reason it is invalid. */
export function toConfirmFields(body: ConfirmBody): { value?: ConfirmFields; error?: string } {
  const billingMonth = parseBillingMonth(body.billingMonth);
  if (billingMonth.error) return { error: billingMonth.error };
  return {
    value: {
      categoryId: body.categoryId,
      creditCardId: body.creditCardId,
      billingMonth: billingMonth.value,
      paymentMethod: body.paymentMethod,
    },
  };
}

export function confirmDeps(repositories: ReturnType<typeof createRepositories>) {
  return {
    pending: repositories.pendingTransaction,
    transactions: repositories.transaction,
    categories: repositories.category,
    purchases: repositories.creditCardPurchase,
    creditCards: repositories.creditCard,
    categoryMemory: repositories.categoryMemory,
  };
}
