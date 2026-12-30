import { suggestBillingMonth } from "../../../src/domain/services/suggestBillingMonth";

describe("suggestBillingMonth", () => {
  it("puts a purchase before the closing day on the purchase month's bill", () => {
    expect(suggestBillingMonth("2026-04-05", 10)).toBe("2026-04");
  });

  it("moves a purchase on or after the closing day to the next month's bill", () => {
    expect(suggestBillingMonth("2026-04-10", 10)).toBe("2026-05");
    expect(suggestBillingMonth("2026-04-25", 10)).toBe("2026-05");
  });

  it("always suggests the next month for a card that closes on the 1st", () => {
    expect(suggestBillingMonth("2026-04-20", 1)).toBe("2026-05");
    expect(suggestBillingMonth("2026-05-01", 1)).toBe("2026-06");
  });

  it("rolls over the year", () => {
    expect(suggestBillingMonth("2026-12-15", 10)).toBe("2027-01");
  });

  it("suggests nothing without a date or a closing day", () => {
    expect(suggestBillingMonth("", 10)).toBe("");
    expect(suggestBillingMonth("2026-04-05", null)).toBe("");
  });
});
