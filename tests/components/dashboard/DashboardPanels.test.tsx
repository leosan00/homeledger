/**
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AnnualSummaryPanel } from "@/components/dashboard/AnnualSummaryPanel";
import { CategoryBreakdown } from "@/components/dashboard/CategoryBreakdown";
import { InvestmentsPanel } from "@/components/dashboard/InvestmentsPanel";
import { MonthBalance } from "@/components/dashboard/MonthBalance";
import { MonthByMonth } from "@/components/dashboard/MonthByMonth";
import { PendingReviewBanner } from "@/components/dashboard/PendingReviewBanner";
import { buildPersonSeries } from "@/components/dashboard/personSeries";
import { PrivacyProvider } from "@/components/layout/PrivacyProvider";
import type { AnnualReportResult, MonthSummary } from "@/domain/services/AnnualReport";

const withPrivacy = (ui: React.ReactElement) => render(<PrivacyProvider>{ui}</PrivacyProvider>);
const text = (el: HTMLElement) => el.textContent?.replace(/ /g, " ");

function months(): MonthSummary[] {
  return Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    income: i < 2 ? 1000 : 0,
    expenses: i < 2 ? 400 : 0,
    balance: i < 2 ? 600 : 0,
    investments: 0,
    investmentsByPerson: {},
    incomeByPerson: {},
    expensesByPerson: {},
  }));
}

beforeEach(() => localStorage.clear());

describe("MonthBalance", () => {
  it("signs income and expenses and keeps the expense stat hook", () => {
    withPrivacy(
      <MonthBalance
        transactions={[
          { type: "INCOME", amount: 1000 },
          { type: "EXPENSE", amount: 200 },
        ]}
        installments={[{ amount: 50 }]}
      />,
    );
    const expenses = document.querySelector('[data-stat="monthly-expenses"]') as HTMLElement;
    expect(text(expenses)).toBe("− R$ 250,00");
    expect(screen.getByText("Saldo do mês")).toBeInTheDocument();
  });

  it("masks amounts in privacy mode", () => {
    localStorage.setItem("hideValues", "true");
    withPrivacy(<MonthBalance transactions={[{ type: "INCOME", amount: 1000 }]} />);
    expect(screen.getAllByText("R$ ••••••")).toHaveLength(3);
  });
});

describe("AnnualSummaryPanel", () => {
  it("shows the year's highest month and how much of the income was left", () => {
    const report: AnnualReportResult = {
      year: 2026,
      months: months(),
      totalIncome: 2000,
      totalExpenses: 800,
      totalBalance: 1200,
      totalInvestments: 0,
    };
    withPrivacy(<AnnualSummaryPanel report={report} />);
    expect(screen.getByRole("heading", { name: "Resumo de 2026" })).toBeInTheDocument();
    expect(screen.getByText("60,0%")).toBeInTheDocument();
    expect(text(screen.getByText(/^jan ·/))).toBe("jan · R$ 400,00");
  });
});

describe("MonthByMonth", () => {
  it("switches from the chart to a table with a yearly total", async () => {
    withPrivacy(
      <MonthByMonth
        year={2026}
        months={months()}
        totals={{ income: 2000, expenses: 800, balance: 1200 }}
        highlightMonth={2}
      />,
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Lista" }));

    expect(screen.getByRole("button", { name: "Lista" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Total 2026" })).toBeInTheDocument();
  });
});

describe("MonthByMonth chart", () => {
  it("renders the shadcn chart by default and a placeholder in privacy mode", () => {
    const props = {
      year: 2026,
      months: months(),
      totals: { income: 2000, expenses: 800, balance: 1200 },
      highlightMonth: 2,
    };
    const { container, unmount } = withPrivacy(<MonthByMonth {...props} />);
    expect(container.querySelector('[data-slot="chart"]')).toBeInTheDocument();
    unmount();

    localStorage.setItem("hideValues", "true");
    const hidden = withPrivacy(<MonthByMonth {...props} />);
    expect(hidden.container.querySelector('[data-slot="chart"]')).not.toBeInTheDocument();
    expect(screen.getByText("Valores ocultos")).toBeInTheDocument();
  });
});

describe("InvestmentsPanel", () => {
  it("keeps an accessible table of monthly contributions beside the chart", () => {
    const data = months().map((m) => (m.month === 3 ? { ...m, investments: 1500 } : m));
    const { container } = withPrivacy(
      <InvestmentsPanel
        year={2026}
        months={data}
        totalInvestments={1500}
        totalIncome={2000}
        highlightMonth={3}
      />,
    );
    expect(container.querySelector('[data-slot="chart"]')).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Aportes por mês em 2026" });
    expect(text(table)).toContain("mar");
    expect(text(table)).toContain("R$ 1.500,00");
  });
});

describe("CategoryBreakdown", () => {
  const categories = [
    { id: "food", name: "Alimentação", parentId: null },
    { id: "home", name: "Moradia", parentId: null },
  ];
  const transactions = [
    { type: "EXPENSE", amount: 300, categoryId: "food" },
    { type: "EXPENSE", amount: 900, categoryId: "home" },
  ];

  it("lists categories largest first for screen readers and draws the chart", () => {
    const { container } = withPrivacy(
      <CategoryBreakdown transactions={transactions} categories={categories} />,
    );
    expect(container.querySelector('[data-slot="chart"]')).toBeInTheDocument();
    const items = screen.getAllByRole("listitem").map(text);
    expect(items[0]).toContain("Moradia");
    expect(items[0]).toContain("(75% do total)");
    expect(items[1]).toContain("Alimentação");
  });

  it("shows masked values without the chart in privacy mode", () => {
    localStorage.setItem("hideValues", "true");
    const { container } = withPrivacy(
      <CategoryBreakdown transactions={transactions} categories={categories} />,
    );
    expect(container.querySelector('[data-slot="chart"]')).not.toBeInTheDocument();
    expect(screen.getAllByText("R$ ••••••")).toHaveLength(2);
  });

  it("teaches what to do when the month has no expenses", () => {
    withPrivacy(<CategoryBreakdown transactions={[]} categories={[]} />);
    expect(screen.getByText("Nenhuma despesa neste mês ainda.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lançar uma despesa" })).toHaveAttribute(
      "href",
      "/transactions?new=1",
    );
  });
});

describe("household view (Casa)", () => {
  const series = buildPersonSeries(
    [
      { id: "a", name: "Ana" },
      { id: "b", name: "Bia" },
    ],
    "",
  );

  it("labels the month-by-month chart with each person who has amounts", () => {
    const data = months().map((m) =>
      m.month === 1 ? { ...m, incomeByPerson: { a: 1000 }, expensesByPerson: { b: 400 } } : m,
    );
    withPrivacy(
      <MonthByMonth
        year={2026}
        months={data}
        totals={{ income: 2000, expenses: 800, balance: 1200 }}
        highlightMonth={null}
        series={series}
      />,
    );
    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText("Bia")).toBeInTheDocument();
    // February has no person: its amounts fall under "Sem pessoa".
    expect(screen.getByText("Sem pessoa")).toBeInTheDocument();
  });

  it("splits categories by person and hides people with nothing that month", () => {
    withPrivacy(
      <CategoryBreakdown
        transactions={[{ type: "EXPENSE", amount: 100, categoryId: null, personId: "a" }]}
        categories={[]}
        series={series}
      />,
    );
    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.queryByText("Bia")).not.toBeInTheDocument();
    expect(screen.queryByText("Sem pessoa")).not.toBeInTheDocument();
  });
});

describe("PendingReviewBanner", () => {
  afterEach(() => {
    (global as { fetch?: unknown }).fetch = undefined;
  });

  it("links to the review screen while purchases are pending", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ pending: [{ id: "a" }, { id: "b" }] }),
    }) as unknown as typeof fetch;
    render(<PendingReviewBanner />);
    const link = await screen.findByRole("link", { name: /2 compras aguardam/ });
    expect(link).toHaveAttribute("href", "/pending-transactions");
  });
});
