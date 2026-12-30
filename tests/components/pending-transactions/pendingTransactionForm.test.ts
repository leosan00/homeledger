import {
  buildConfirmBody,
  canConfirm,
  initialPaymentChoice,
  type PendingItem,
  pendingBillingMonth,
  requiresBillingMonth,
} from "../../../src/components/pending-transactions/pendingTransactionForm";

const item = (overrides: Partial<PendingItem> = {}): PendingItem => ({
  id: "pending-1",
  personId: "person-1",
  amount: 12.5,
  createdAt: "2026-11-16T12:00:00.000Z",
  occurredOn: "2026-11-16T00:00:00.000Z",
  merchant: "Padaria",
  cardName: "Nubank",
  creditCardId: null,
  suggestedCategoryId: null,
  ...overrides,
});

describe("initialPaymentChoice", () => {
  it("starts on the card the Wallet purchase was matched to", () => {
    expect(initialPaymentChoice(item({ creditCardId: "card-fixed" }))).toBe("card:card-fixed");
  });

  it("starts on debit when no registered card was matched", () => {
    expect(initialPaymentChoice(item())).toBe("DEBIT_CARD");
  });
});

describe("requiresBillingMonth", () => {
  it("is true for any card: the bill is always picked", () => {
    expect(requiresBillingMonth("card:card-1")).toBe(true);
    expect(requiresBillingMonth("PIX")).toBe(false);
  });
});

describe("pendingBillingMonth", () => {
  const cards = [
    { id: "card-1", name: "BTG", closureDay: 1 },
    { id: "card-2", name: "C6", closureDay: null },
  ];
  const purchase = item({ occurredOn: "2026-11-16T00:00:00.000Z" });

  it("suggests the bill from the card's closing day", () => {
    expect(pendingBillingMonth("card:card-1", "", purchase, cards)).toBe("2026-12");
  });

  it("keeps the bill the user picked", () => {
    expect(pendingBillingMonth("card:card-1", "2027-01", purchase, cards)).toBe("2027-01");
  });

  it("is empty for a card without a closing day and for other payments", () => {
    expect(pendingBillingMonth("card:card-2", "", purchase, cards)).toBe("");
    expect(pendingBillingMonth("PIX", "", purchase, cards)).toBe("");
  });
});

describe("canConfirm", () => {
  it("blocks a card purchase until a billing month is chosen", () => {
    expect(canConfirm("card:card-1", "")).toBe(false);
    expect(canConfirm("card:card-1", "2026-12")).toBe(true);
  });

  it("does not ask for a billing month otherwise", () => {
    expect(canConfirm("DEBIT_CARD", "")).toBe(true);
  });
});

describe("buildConfirmBody", () => {
  it("sends a payment method and no card for a non-credit purchase", () => {
    expect(
      buildConfirmBody({ choice: "PIX", categoryId: "cat-1", billingMonth: "2026-12" }),
    ).toEqual({ categoryId: "cat-1", creditCardId: null, paymentMethod: "PIX" });
  });

  it("sends the card with the chosen billing month", () => {
    expect(
      buildConfirmBody({ choice: "card:card-1", categoryId: "cat-1", billingMonth: "2026-12" }),
    ).toEqual({ categoryId: "cat-1", creditCardId: "card-1", billingMonth: "2026-12" });
  });

  it("sends null when no category was chosen", () => {
    expect(buildConfirmBody({ choice: "DEBIT_CARD", categoryId: "", billingMonth: "" })).toEqual({
      categoryId: null,
      creditCardId: null,
      paymentMethod: "DEBIT_CARD",
    });
  });
});
