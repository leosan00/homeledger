import { remainingAmount } from "@/components/credit-cards/BillView.helpers";

const inst = (amount: number, isPaid: boolean) => ({ amount, isPaid });

describe("remainingAmount", () => {
  it("counts only the unpaid installments", () => {
    expect(remainingAmount([inst(100, true), inst(40, false)], [])).toBe(40);
  });

  it("takes refunds off what is still open", () => {
    expect(remainingAmount([inst(100, false), inst(40, true)], [{ amount: 30 }])).toBe(70);
  });

  it("is zero for a paid bill, even with a refund", () => {
    expect(remainingAmount([inst(100, true)], [{ amount: 30 }])).toBe(0);
  });

  it("never goes below zero", () => {
    expect(remainingAmount([inst(20, false)], [{ amount: 50 }])).toBe(0);
    expect(remainingAmount([], [{ amount: 50 }])).toBe(0);
  });
});
