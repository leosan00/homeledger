import { cookies } from "next/headers";
import { AnnualSummaryPanel } from "@/components/dashboard/AnnualSummaryPanel";
import { CategoryBreakdown } from "@/components/dashboard/CategoryBreakdown";
import { InvestmentsPanel } from "@/components/dashboard/InvestmentsPanel";
import { MonthBalance } from "@/components/dashboard/MonthBalance";
import { MonthByMonth } from "@/components/dashboard/MonthByMonth";
import { Panel } from "@/components/dashboard/Panel";
import { PendingReviewBanner } from "@/components/dashboard/PendingReviewBanner";
import { buildPersonSeries, type PersonRef } from "@/components/dashboard/personSeries";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { YearNav } from "@/components/dashboard/YearNav";
import { MonthNav } from "@/components/monthly-view/MonthNav";
import type { AnnualReportResult } from "@/domain/services/AnnualReport";

type Category = { id: string; name: string; parentId: string | null };

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

async function getCategories(): Promise<Category[]> {
  const res = await fetch(`${BASE_URL}/api/categories`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data.categories;
}

async function getPeople(): Promise<PersonRef[]> {
  const res = await fetch(`${BASE_URL}/api/people`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data.people ?? [];
}

/** People are only needed for the household view's per-person charts. */
function loadPeople(selectedPersonId: string): Promise<PersonRef[]> {
  return selectedPersonId ? Promise.resolve([]) : getPeople();
}

async function getMonthlyView(year: number, month: number, personId?: string) {
  const params = new URLSearchParams({
    year: String(year),
    month: String(month),
    filterBy: "transactionMonth",
  });
  if (personId) params.set("personId", personId);
  const res = await fetch(`${BASE_URL}/api/monthly-view?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) return { transactions: [], installments: [] };
  return res.json();
}

async function getAnnualReport(
  year: number,
  personId?: string,
): Promise<AnnualReportResult | null> {
  const params = new URLSearchParams({ year: String(year) });
  if (personId) params.set("personId", personId);
  const res = await fetch(`${BASE_URL}/api/annual-report?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

type SearchParams = {
  annualYear?: string;
  monthYear?: string;
  monthMonth?: string;
};

/**
 * One year for the whole page: the year and month navs keep both params equal, and an older
 * link with only one of them still lines the two sections up.
 */
function resolvePeriod(searchParams: SearchParams, now: Date) {
  const yearParam = searchParams.annualYear ?? searchParams.monthYear;
  const annualYear = yearParam ? parseInt(yearParam, 10) : now.getFullYear();
  const monthMonth = searchParams.monthMonth
    ? parseInt(searchParams.monthMonth, 10)
    : now.getMonth() + 1;
  return { annualYear, monthYear: annualYear, monthMonth };
}

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const now = new Date();
  const globalPersonId = cookies().get("global-person-id")?.value ?? "";

  const { annualYear, monthYear, monthMonth } = resolvePeriod(searchParams, now);

  const [people, categories, { transactions, installments }, annualReport] = await Promise.all([
    loadPeople(globalPersonId),
    getCategories(),
    getMonthlyView(monthYear, monthMonth, globalPersonId || undefined),
    getAnnualReport(annualYear, globalPersonId || undefined),
  ]);
  // "Casa" (no person picked): the charts split each bar by person.
  const series = buildPersonSeries(people, globalPersonId);
  const highlightMonth = annualYear === now.getFullYear() ? now.getMonth() + 1 : null;

  return (
    <div className="flex flex-col gap-5 sm:gap-7">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-semibold tracking-tight sm:text-2xl">Visão geral</h1>
        <YearNav year={annualYear} />
      </header>

      {annualReport ? (
        <div className="flex flex-wrap items-stretch gap-4 sm:gap-5">
          <AnnualSummaryPanel report={annualReport} />
          <InvestmentsPanel
            year={annualYear}
            months={annualReport.months}
            totalInvestments={annualReport.totalInvestments}
            totalIncome={annualReport.totalIncome}
            highlightMonth={highlightMonth}
            series={series}
          />
        </div>
      ) : (
        <Panel className="flex-row flex-wrap items-center justify-between">
          <p className="text-sm text-muted-foreground">Falha ao carregar o resumo do ano.</p>
          <RetryButton />
        </Panel>
      )}

      <Panel aria-labelledby="monthly-title" className="gap-[18px] sm:gap-[22px]">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <h2
            id="monthly-title"
            className="text-[15px] font-semibold text-muted-foreground sm:text-base"
          >
            Gastos mensais
          </h2>
          <MonthNav
            year={monthYear}
            month={monthMonth}
            paramPrefix="month"
            basePath="/dashboard"
            linkedYearParam="annualYear"
            labelClassName="flex-1 select-none text-center text-xl font-semibold tracking-tight sm:mx-2 sm:flex-none sm:min-w-44"
          />
        </div>
        <MonthBalance transactions={transactions} installments={installments} />
        <PendingReviewBanner />
        {annualReport && (
          <>
            <hr className="m-0 border-0 border-t border-border" />
            <MonthByMonth
              year={annualYear}
              months={annualReport.months}
              totals={{
                income: annualReport.totalIncome,
                expenses: annualReport.totalExpenses,
                balance: annualReport.totalBalance,
              }}
              highlightMonth={highlightMonth}
              series={series}
            />
          </>
        )}
        <hr className="m-0 border-0 border-t border-border" />
        <CategoryBreakdown
          transactions={transactions}
          installments={installments}
          categories={categories}
          series={series}
        />
      </Panel>
    </div>
  );
}
