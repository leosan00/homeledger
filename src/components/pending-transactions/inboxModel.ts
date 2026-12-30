import {
  buildConfirmBody,
  type ConfirmBody,
  canConfirm,
  initialPaymentChoice,
  type PendingItem,
  pendingBillingMonth,
  type ReviewCard,
} from "./pendingTransactionForm";

/** What the user has chosen so far for one purchase in the inbox. */
export type Draft = { choice: string; categoryId: string; billingMonth: string };
export type Drafts = Record<string, Draft>;

/** One entry of the batch endpoint's answer. */
export type BatchItemResult = {
  id: string;
  action: "confirm" | "discard";
  status: "ok" | "already-resolved" | "failed";
  isDuplicate?: boolean;
  error?: string;
};

type Category = { id: string; name: string; parentId: string | null };

export function initialDraft(item: PendingItem): Draft {
  return {
    choice: initialPaymentChoice(item),
    categoryId: item.suggestedCategoryId ?? "",
    billingMonth: "",
  };
}

export function draftMonth(item: PendingItem, draft: Draft, cards: ReviewCard[]): string {
  return pendingBillingMonth(draft.choice, draft.billingMonth, item, cards);
}

/** A purchase can be confirmed in one click once it has a category and, on a card, a bill. */
export function isReady(item: PendingItem, draft: Draft, cards: ReviewCard[]): boolean {
  return draft.categoryId !== "" && canConfirm(draft.choice, draftMonth(item, draft, cards));
}

export function confirmPayload(
  item: PendingItem,
  draft: Draft,
  cards: ReviewCard[],
): ConfirmBody & { id: string } {
  const body = buildConfirmBody({
    choice: draft.choice,
    categoryId: draft.categoryId,
    billingMonth: draftMonth(item, draft, cards),
  });
  return { id: item.id, ...body };
}

export function readyIds(items: PendingItem[], drafts: Drafts, cards: ReviewCard[]): string[] {
  return items.filter((item) => isReady(item, drafts[item.id], cards)).map((item) => item.id);
}

const cents = (n: number) => Math.round(n * 100) / 100;

export function summarize(items: PendingItem[], drafts: Drafts) {
  let total = 0;
  let uncategorizedAmount = 0;
  let uncategorizedCount = 0;
  let oldest: PendingItem | null = null;
  for (const item of items) {
    total += item.amount;
    if (!drafts[item.id]?.categoryId) {
      uncategorizedCount += 1;
      uncategorizedAmount += item.amount;
    }
    if (!oldest || item.occurredOn < oldest.occurredOn) oldest = item;
  }
  return {
    count: items.length,
    total: cents(total),
    categorized: items.length - uncategorizedCount,
    uncategorized: { count: uncategorizedCount, amount: cents(uncategorizedAmount) },
    oldest,
  };
}

/** What a batch did: which purchases leave the inbox and which stay because they failed. */
export function tallyResults(results: BatchItemResult[]) {
  const tally = {
    removed: [] as string[],
    confirmed: 0,
    discarded: 0,
    duplicates: 0,
    failed: [] as string[],
  };
  for (const result of results) {
    if (result.status === "failed") {
      tally.failed.push(result.id);
      continue;
    }
    tally.removed.push(result.id);
    if (result.status !== "ok") continue;
    if (result.action === "confirm") {
      tally.confirmed += 1;
      if (result.isDuplicate) tally.duplicates += 1;
    } else {
      tally.discarded += 1;
    }
  }
  return tally;
}

/** Categories offered as one-tap buttons: those suggested in the queue, then leaf categories. */
export function quickCategoryIds(
  items: PendingItem[],
  categories: Category[],
  limit: number,
): string[] {
  const known = new Set(categories.map((c) => c.id));
  const parents = new Set(categories.map((c) => c.parentId).filter(Boolean));
  const ids: string[] = [];
  const add = (id: string | null) => {
    if (id && known.has(id) && !ids.includes(id) && ids.length < limit) ids.push(id);
  };
  for (const item of items) add(item.suggestedCategoryId);
  for (const category of categories) if (!parents.has(category.id)) add(category.id);
  return ids;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Toast lines for a finished batch, in the order they should show. */
export function batchMessages(tally: ReturnType<typeof tallyResults>) {
  const done: string[] = [];
  if (tally.confirmed > 0)
    done.push(plural(tally.confirmed, "compra confirmada", "compras confirmadas"));
  if (tally.discarded > 0) done.push(plural(tally.discarded, "descartada", "descartadas"));
  return {
    success: done.length > 0 ? done.join(" · ") : null,
    warning:
      tally.duplicates > 0
        ? `${plural(tally.duplicates, "parece repetir", "parecem repetir")} um lançamento já registrado. Confira em Transações.`
        : null,
    error:
      tally.failed.length > 0
        ? `${plural(tally.failed.length, "compra não pôde", "compras não puderam")} ser registrada${tally.failed.length === 1 ? "" : "s"}. Confira e tente de novo.`
        : null,
  };
}
