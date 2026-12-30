import {
  closingLabel,
  dueLabel,
  loyaltyLabel,
  summarizeBills,
} from "@/components/credit-cards/cardTiles";

describe("closingLabel", () => {
  it("names the closing day, zero-padded", () => {
    expect(closingLabel({ closureDay: 8, dueDayOfMonth: 5 })).toBe("dia 08");
  });

  it("is null when the card has no closing day", () => {
    expect(closingLabel({ closureDay: null, dueDayOfMonth: 5 })).toBeNull();
  });
});

describe("dueLabel", () => {
  it("names the due day, zero-padded", () => {
    expect(dueLabel({ closureDay: null, dueDayOfMonth: 5 })).toBe("dia 05");
    expect(dueLabel({ closureDay: null, dueDayOfMonth: 20 })).toBe("dia 20");
  });

  it("is null when the card has no due day", () => {
    expect(dueLabel({ closureDay: 8, dueDayOfMonth: null })).toBeNull();
  });
});

describe("loyaltyLabel", () => {
  it("joins the program and points per dollar", () => {
    expect(loyaltyLabel("Smiles", 1)).toBe("Smiles · 1,0 pt por US$");
    expect(loyaltyLabel("LATAM Pass", 2.2)).toBe("LATAM Pass · 2,2 pts por US$");
    expect(loyaltyLabel("Livelo", 1.25)).toBe("Livelo · 1,25 pt por US$");
  });

  it("shows only the program when the rate is unknown", () => {
    expect(loyaltyLabel("Smiles", null)).toBe("Smiles");
  });
});

describe("summarizeBills", () => {
  const entry = (
    id: string,
    total: number,
    installments: { amount: number; isPaid: boolean }[],
    refunds: { amount: number }[] = [],
  ) => ({ card: { id }, total, installments, refunds });

  it("keeps each card's total and what is still open", () => {
    const { byCard } = summarizeBills([
      entry("a", 150, [
        { amount: 100, isPaid: true },
        { amount: 50, isPaid: false },
      ]),
    ]);
    expect(byCard.get("a")).toEqual({ total: 150, remaining: 50 });
  });

  it("adds up what is open across cards", () => {
    const { openTotal } = summarizeBills([
      entry("a", 100, [{ amount: 100, isPaid: false }], [{ amount: 20 }]),
      entry("b", 40, [{ amount: 40, isPaid: false }]),
      entry("c", 70, [{ amount: 70, isPaid: true }]),
    ]);
    expect(openTotal).toBe(120);
  });

  it("is empty with no bills", () => {
    const { byCard, openTotal } = summarizeBills([]);
    expect(byCard.size).toBe(0);
    expect(openTotal).toBe(0);
  });
});
