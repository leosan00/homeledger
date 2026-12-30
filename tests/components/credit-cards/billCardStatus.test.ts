import { billDatesLine, billStatus } from "@/components/credit-cards/billCardStatus";

describe("billStatus", () => {
  it("is paid when every installment is paid", () => {
    expect(billStatus([{ isPaid: true }, { isPaid: true }])).toBe("paid");
  });

  it("is open while any installment is unpaid", () => {
    expect(billStatus([{ isPaid: true }, { isPaid: false }])).toBe("open");
  });

  it("is open for a bill with refunds only", () => {
    expect(billStatus([])).toBe("open");
  });
});

describe("billDatesLine", () => {
  it("names the card's closing and due days", () => {
    expect(billDatesLine({ closureDay: 28, dueDayOfMonth: 5 })).toBe("fecha dia 28 · vence dia 05");
  });

  it("leaves out a day the card does not have", () => {
    expect(billDatesLine({ closureDay: null, dueDayOfMonth: 10 })).toBe("vence dia 10");
    expect(billDatesLine({ closureDay: 3, dueDayOfMonth: null })).toBe("fecha dia 03");
  });

  it("is empty when the card has neither day", () => {
    expect(billDatesLine({ closureDay: null, dueDayOfMonth: null })).toBe("");
  });
});
