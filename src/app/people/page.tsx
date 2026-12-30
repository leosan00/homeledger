import { PeopleGrid, type PeoplePeriod } from "@/components/people/PeopleGrid";
import {
  buildPersonSummaries,
  combineMonthViews,
  type MonthView,
} from "@/components/people/personSummaries";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

async function getList<T>(path: string, key: string): Promise<T[]> {
  const res = await fetch(`${BASE_URL}${path}`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data[key] ?? [];
}

type SearchParams = { year?: string; month?: string; period?: string };

/** The year and month on show: each param when valid, else today's (a year view has no month). */
function resolvePeriodDate(searchParams: SearchParams, now: Date) {
  const year = Number(searchParams.year);
  const month = Number(searchParams.month);
  return {
    year: searchParams.year && Number.isInteger(year) ? year : now.getFullYear(),
    month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : now.getMonth() + 1,
  };
}

async function getMonthView(year: number, month: number): Promise<MonthView | null> {
  const query = new URLSearchParams({
    year: String(year),
    month: String(month),
    filterBy: "transactionMonth",
  });
  return fetch(`${BASE_URL}/api/monthly-view?${query.toString()}`, { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
}

/**
 * The period's entries, or null when a month failed to load. A year is its twelve months put
 * together, so recurring entries and installments count exactly as they do month by month.
 */
async function getPeriodView(period: PeoplePeriod, year: number, month: number) {
  const months = period === "year" ? Array.from({ length: 12 }, (_, i) => i + 1) : [month];
  return combineMonthViews(await Promise.all(months.map((m) => getMonthView(year, m))));
}

export default async function PeoplePage({ searchParams }: { searchParams: SearchParams }) {
  const period: PeoplePeriod = searchParams.period === "year" ? "year" : "month";
  const { year, month } = resolvePeriodDate(searchParams, new Date());

  const [people, categories, cards, view] = await Promise.all([
    getList<{ id: string; name: string; createdAt: string }>("/api/people", "people"),
    getList<{ id: string; name: string; parentId: string | null }>("/api/categories", "categories"),
    getList<{ id: string; name: string }>("/api/credit-cards", "cards"),
    getPeriodView(period, year, month),
  ]);

  const summaries = buildPersonSummaries({
    people,
    transactions: view?.transactions ?? [],
    installments: view?.installments ?? [],
    categories,
    cards,
  });

  return (
    <PeopleGrid
      period={period}
      year={year}
      month={month}
      household={summaries.household}
      people={summaries.people}
      spendingUnavailable={view === null}
    />
  );
}
