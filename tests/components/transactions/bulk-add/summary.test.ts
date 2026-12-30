import { summarize } from "@/components/transactions/bulk-add/summary";
import { createEmptyRow } from "@/components/transactions/bulk-add/types";

const row = (patch = {}) => ({
  ...createEmptyRow({ personId: "p", date: "2026-08-17", payment: "PIX" }),
  ...patch,
});

describe("summarize", () => {
  it("counts only rows still to send and splits expenses from incomes", () => {
    const rows = [
      row(),
      row({ amount: "10,50" }),
      row({ amount: "100,00", payment: "card:a", numberOfInstallments: "3" }),
      row({ amount: "1.000,00", type: "income" as const }),
      row({ amount: "99,00", status: "success" as const }),
    ];

    expect(summarize(rows)).toEqual({ count: 3, expenseCents: 11050, incomeCents: 100000 });
  });
});
