import { buildAnnualSummary } from "@/components/dashboard/annualSummary";
import type { AnnualReportResult, MonthSummary } from "@/domain/services/AnnualReport";

function month(m: number, income: number, expenses: number): MonthSummary {
  return {
    month: m,
    income,
    expenses,
    balance: income - expenses,
    investments: 0,
    investmentsByPerson: {},
    incomeByPerson: {},
    expensesByPerson: {},
  };
}

function report(months: MonthSummary[]): AnnualReportResult {
  const all = Array.from(
    { length: 12 },
    (_, i) => months.find((m) => m.month === i + 1) ?? month(i + 1, 0, 0),
  );
  const totalIncome = all.reduce((s, m) => s + m.income, 0);
  const totalExpenses = all.reduce((s, m) => s + m.expenses, 0);
  return {
    year: 2026,
    months: all,
    totalIncome,
    totalExpenses,
    totalBalance: totalIncome - totalExpenses,
    totalInvestments: 0,
  };
}

describe("buildAnnualSummary", () => {
  it("averages expenses over the months that had any movement", () => {
    const summary = buildAnnualSummary(report([month(1, 1000, 300), month(2, 1000, 500)]));
    expect(summary.averageMonthlyExpense).toBe(400);
  });

  it("finds the month with the highest expenses", () => {
    const summary = buildAnnualSummary(
      report([month(1, 1000, 300), month(5, 0, 900), month(7, 1000, 200)]),
    );
    expect(summary.highestExpenseMonth).toEqual({ month: 5, amount: 900 });
  });

  it("reports the share of income left after expenses", () => {
    const summary = buildAnnualSummary(report([month(1, 1000, 750)]));
    expect(summary.savingsRate).toBeCloseTo(0.25);
  });

  it("has no savings rate, average or highest month for an empty year", () => {
    const summary = buildAnnualSummary(report([]));
    expect(summary.savingsRate).toBeNull();
    expect(summary.averageMonthlyExpense).toBe(0);
    expect(summary.highestExpenseMonth).toBeNull();
  });
});
