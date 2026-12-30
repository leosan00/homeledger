import { resolveBillingMonth } from "../../../src/application/services/resolveBillingMonth";

describe("resolveBillingMonth", () => {
  it("uses the billing month the user picked", () => {
    expect(resolveBillingMonth({ year: 2026, month: 8 })).toEqual({ year: 2026, month: 8 });
  });

  it("requires a billing month: the card no longer works it out", () => {
    expect(() => resolveBillingMonth(undefined)).toThrow("Billing month is required");
  });

  it("rejects an invalid month", () => {
    expect(() => resolveBillingMonth({ year: 2026, month: 13 })).toThrow(
      "Billing month must be between 1 and 12",
    );
  });
});
