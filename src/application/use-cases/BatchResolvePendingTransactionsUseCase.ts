import { NotFoundError, PendingTransactionResolvedError } from "../../domain/errors";
import type { BillingMonth } from "../../domain/services/InstallmentPurchase";

export type BatchConfirmItem = {
  id: string;
  categoryId: string | null;
  creditCardId: string | null;
  billingMonth?: BillingMonth;
  paymentMethod?: string;
};

type Actions<C extends BatchConfirmItem> = {
  confirm: (item: C) => Promise<{ isDuplicate: boolean }>;
  discard: (id: string) => Promise<void>;
};

export type BatchItemResult =
  | { id: string; action: "confirm"; status: "ok"; isDuplicate: boolean }
  | { id: string; action: "discard"; status: "ok" }
  | { id: string; action: "confirm" | "discard"; status: "already-resolved" }
  | { id: string; action: "confirm" | "discard"; status: "failed"; error: string };

function assertDistinct(confirmIds: string[], discardIds: string[]) {
  const discard = new Set(discardIds);
  if (confirmIds.some((id) => discard.has(id))) {
    throw new Error("A pending transaction cannot be both confirmed and discarded");
  }
  const all = [...confirmIds, ...discardIds];
  if (new Set(all).size !== all.length) {
    throw new Error("A pending transaction was listed twice");
  }
}

async function attempt(
  id: string,
  action: "confirm" | "discard",
  run: () => Promise<BatchItemResult>,
): Promise<BatchItemResult> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof PendingTransactionResolvedError || error instanceof NotFoundError) {
      return { id, action, status: "already-resolved" };
    }
    const message = error instanceof Error ? error.message : "Unexpected error";
    return { id, action, status: "failed", error: message };
  }
}

/**
 * Confirms and discards several pending purchases in one go. Each purchase is resolved on its own,
 * so one failing leaves the others resolved; the result says what happened to each.
 */
export async function batchResolvePendingTransactionsUseCase<C extends BatchConfirmItem>(
  input: { confirm: C[]; discard: string[] },
  actions: Actions<C>,
): Promise<BatchItemResult[]> {
  assertDistinct(
    input.confirm.map((item) => item.id),
    input.discard,
  );

  const results: BatchItemResult[] = [];
  for (const item of input.confirm) {
    results.push(
      await attempt(item.id, "confirm", async () => {
        const { isDuplicate } = await actions.confirm(item);
        return { id: item.id, action: "confirm", status: "ok", isDuplicate };
      }),
    );
  }
  for (const id of input.discard) {
    results.push(
      await attempt(id, "discard", async () => {
        await actions.discard(id);
        return { id, action: "discard", status: "ok" };
      }),
    );
  }
  return results;
}
