import type { AnnualReportResult } from "@/domain/services/AnnualReport";

export type AnnualSummary = {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  /** Mean expense over the months that had any income or expense (0 when none did). */
  averageMonthlyExpense: number;
  highestExpenseMonth: { month: number; amount: number } | null;
  /** Share of income left after expenses (0–1, negative when overspent); null without income. */
  savingsRate: number | null;
};

export function buildAnnualSummary(report: AnnualReportResult): AnnualSummary {
  const activeMonths = report.months.filter((m) => m.income > 0 || m.expenses > 0);
  const averageMonthlyExpense =
    activeMonths.length > 0
      ? activeMonths.reduce((s, m) => s + m.expenses, 0) / activeMonths.length
      : 0;

  let highestExpenseMonth: AnnualSummary["highestExpenseMonth"] = null;
  for (const m of report.months) {
    if (m.expenses > 0 && (!highestExpenseMonth || m.expenses > highestExpenseMonth.amount)) {
      highestExpenseMonth = { month: m.month, amount: m.expenses };
    }
  }

  return {
    totalIncome: report.totalIncome,
    totalExpenses: report.totalExpenses,
    balance: report.totalBalance,
    averageMonthlyExpense,
    highestExpenseMonth,
    savingsRate: report.totalIncome > 0 ? report.totalBalance / report.totalIncome : null,
  };
}
