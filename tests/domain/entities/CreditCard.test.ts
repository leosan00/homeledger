import { createCreditCard } from "../../../src/domain/entities/CreditCard";

const baseFixed = {
  id: "card-1",
  name: "Nubank",
  closureDay: 25,
  dueDayOfMonth: 10,
};

describe("createCreditCard", () => {
  it("creates a card with its closing and due days", () => {
    const card = createCreditCard(baseFixed);
    expect(card.id).toBe("card-1");
    expect(card.name).toBe("Nubank");
    expect(card.closureDay).toBe(25);
    expect(card.dueDayOfMonth).toBe(10);
  });

  it("allows a card without closing or due day", () => {
    const card = createCreditCard({ id: "card-2", name: "Itaú" });
    expect(card.closureDay).toBeNull();
    expect(card.dueDayOfMonth).toBeNull();
  });

  it("throws when name is empty", () => {
    expect(() => createCreditCard({ ...baseFixed, name: "" })).toThrow("Name is required");
  });

  it("throws when name is only whitespace", () => {
    expect(() => createCreditCard({ ...baseFixed, name: "   " })).toThrow("Name is required");
  });

  it("throws when closureDay is outside 1 to 31", () => {
    expect(() => createCreditCard({ ...baseFixed, closureDay: 0 })).toThrow(
      "closureDay must be between 1 and 31",
    );
    expect(() => createCreditCard({ ...baseFixed, closureDay: 32 })).toThrow(
      "closureDay must be between 1 and 31",
    );
  });

  it("throws when dueDayOfMonth is outside 1 to 31", () => {
    expect(() => createCreditCard({ ...baseFixed, dueDayOfMonth: 0 })).toThrow(
      "dueDayOfMonth must be between 1 and 31",
    );
    expect(() => createCreditCard({ ...baseFixed, dueDayOfMonth: 32 })).toThrow(
      "dueDayOfMonth must be between 1 and 31",
    );
  });

  it("defaults the color to Ledger Green and leaves the loyalty fields empty", () => {
    const card = createCreditCard(baseFixed);
    expect(card.color).toBe("#0b6544");
    expect(card.loyaltyProgramId).toBeNull();
    expect(card.pointsPerDollar).toBeNull();
  });

  it("keeps a valid hex color, lowercased", () => {
    const card = createCreditCard({ ...baseFixed, color: "#6B2FA8" });
    expect(card.color).toBe("#6b2fa8");
  });

  it("throws when the color is not a #rrggbb hex", () => {
    expect(() => createCreditCard({ ...baseFixed, color: "purple" })).toThrow(
      "color must be a hex color like #0b6544",
    );
  });

  it("keeps the loyalty program and points per dollar", () => {
    const card = createCreditCard({
      ...baseFixed,
      loyaltyProgramId: "prog-1",
      pointsPerDollar: 2.2,
    });
    expect(card.loyaltyProgramId).toBe("prog-1");
    expect(card.pointsPerDollar).toBe(2.2);
  });

  it("allows a loyalty program without points per dollar", () => {
    const card = createCreditCard({ ...baseFixed, loyaltyProgramId: "prog-1" });
    expect(card.pointsPerDollar).toBeNull();
  });

  it("throws when points per dollar is set without a loyalty program", () => {
    expect(() => createCreditCard({ ...baseFixed, pointsPerDollar: 1 })).toThrow(
      "pointsPerDollar requires a loyalty program",
    );
  });

  it("throws when points per dollar is not positive", () => {
    expect(() =>
      createCreditCard({ ...baseFixed, loyaltyProgramId: "prog-1", pointsPerDollar: 0 }),
    ).toThrow("pointsPerDollar must be greater than 0");
  });
});
