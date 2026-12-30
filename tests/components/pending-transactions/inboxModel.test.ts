import {
  batchMessages,
  confirmPayload,
  type Draft,
  initialDraft,
  isReady,
  quickCategoryIds,
  readyIds,
  summarize,
  tallyResults,
} from "../../../src/components/pending-transactions/inboxModel";
import type { PendingItem } from "../../../src/components/pending-transactions/pendingTransactionForm";

const item = (overrides: Partial<PendingItem> = {}): PendingItem => ({
  id: "p1",
  personId: "person-1",
  amount: 100,
  occurredOn: "2026-12-18T00:00:00.000Z",
  createdAt: "2026-12-18T12:00:00.000Z",
  merchant: "Posto Shell",
  cardName: "Nubank",
  creditCardId: null,
  suggestedCategoryId: null,
  ...overrides,
});

const cards = [{ id: "card-1", name: "Nubank", closureDay: 10 }];

describe("initialDraft", () => {
  it("starts with the suggested category and the matched card", () => {
    expect(initialDraft(item({ suggestedCategoryId: "cat-1", creditCardId: "card-1" }))).toEqual({
      choice: "card:card-1",
      categoryId: "cat-1",
      billingMonth: "",
    });
  });
});

describe("isReady", () => {
  it("needs a category", () => {
    const it1 = item();
    expect(isReady(it1, initialDraft(it1), cards)).toBe(false);
    expect(isReady(it1, { ...initialDraft(it1), categoryId: "cat-1" }, cards)).toBe(true);
  });

  it("accepts a card purchase whose bill comes from the closing day", () => {
    const it1 = item({ creditCardId: "card-1", suggestedCategoryId: "cat-1" });
    expect(isReady(it1, initialDraft(it1), cards)).toBe(true);
  });

  it("refuses a card purchase with no bill to suggest", () => {
    const it1 = item({ creditCardId: "card-x", suggestedCategoryId: "cat-1" });
    expect(isReady(it1, initialDraft(it1), [{ id: "card-x", name: "X", closureDay: null }])).toBe(
      false,
    );
  });
});

describe("confirmPayload", () => {
  it("sends the suggested bill of a card purchase", () => {
    const it1 = item({ creditCardId: "card-1", suggestedCategoryId: "cat-1" });
    expect(confirmPayload(it1, initialDraft(it1), cards)).toEqual({
      id: "p1",
      categoryId: "cat-1",
      creditCardId: "card-1",
      billingMonth: "2027-01",
    });
  });

  it("sends the payment method of a purchase without card", () => {
    const it1 = item();
    const draft: Draft = { choice: "PIX", categoryId: "", billingMonth: "" };
    expect(confirmPayload(it1, draft, cards)).toEqual({
      id: "p1",
      categoryId: null,
      creditCardId: null,
      paymentMethod: "PIX",
    });
  });
});

describe("readyIds", () => {
  it("lists only the purchases that can be confirmed as they are", () => {
    const items = [item({ id: "a", suggestedCategoryId: "c" }), item({ id: "b" })];
    const drafts = Object.fromEntries(items.map((i) => [i.id, initialDraft(i)]));
    expect(readyIds(items, drafts, cards)).toEqual(["a"]);
  });
});

describe("summarize", () => {
  it("totals the queue and finds the oldest purchase", () => {
    const items = [
      item({ id: "a", amount: 215.1, suggestedCategoryId: "c" }),
      item({ id: "b", amount: 64.3, occurredOn: "2026-12-13T00:00:00.000Z" }),
      item({ id: "c", amount: 20 }),
    ];
    const drafts = Object.fromEntries(items.map((i) => [i.id, initialDraft(i)]));

    expect(summarize(items, drafts)).toEqual({
      count: 3,
      total: 299.4,
      categorized: 1,
      uncategorized: { count: 2, amount: 84.3 },
      oldest: items[1],
    });
  });

  it("has no oldest purchase when the queue is empty", () => {
    expect(summarize([], {}).oldest).toBeNull();
  });
});

describe("tallyResults", () => {
  it("drops resolved purchases and counts the failures", () => {
    expect(
      tallyResults([
        { id: "a", action: "confirm", status: "ok", isDuplicate: true },
        { id: "b", action: "discard", status: "ok" },
        { id: "c", action: "confirm", status: "already-resolved" },
        { id: "d", action: "confirm", status: "failed", error: "x" },
      ]),
    ).toEqual({
      removed: ["a", "b", "c"],
      confirmed: 1,
      discarded: 1,
      duplicates: 1,
      failed: ["d"],
    });
  });
});

describe("quickCategoryIds", () => {
  const categories = [
    { id: "food", name: "Alimentação", parentId: null },
    { id: "market", name: "Mercado", parentId: "food" },
    { id: "fun", name: "Lazer", parentId: null },
    { id: "home", name: "Casa", parentId: null },
  ];

  it("puts categories suggested in the queue first, then fills with leaf categories", () => {
    const items = [item({ suggestedCategoryId: "fun" }), item({ suggestedCategoryId: "fun" })];
    expect(quickCategoryIds(items, categories, 3)).toEqual(["fun", "market", "home"]);
  });
});

describe("batchMessages", () => {
  const tally = { removed: [], confirmed: 0, discarded: 0, duplicates: 0, failed: [] as string[] };

  it("sums up what was confirmed and discarded", () => {
    expect(batchMessages({ ...tally, confirmed: 3, discarded: 1 })).toEqual({
      success: "3 compras confirmadas · 1 descartada",
      warning: null,
      error: null,
    });
  });

  it("warns about duplicates and failures", () => {
    const messages = batchMessages({ ...tally, confirmed: 1, duplicates: 1, failed: ["a", "b"] });
    expect(messages.success).toBe("1 compra confirmada");
    expect(messages.warning).toBe(
      "1 parece repetir um lançamento já registrado. Confira em Transações.",
    );
    expect(messages.error).toBe("2 compras não puderam ser registradas. Confira e tente de novo.");
  });
});
