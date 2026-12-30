import { CategoriesScreen } from "@/components/categories/CategoriesScreen";
import type { CategoryItem } from "@/components/categories/category.types";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

type SearchParams = { year?: string; month?: string };

async function getCategories(): Promise<CategoryItem[]> {
  const res = await fetch(`${BASE_URL}/api/categories`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data.categories ?? [];
}

async function getMonthEntries(year: number, month: number) {
  const query = new URLSearchParams({
    year: String(year),
    month: String(month),
    filterBy: "transactionMonth",
  });
  return fetch(`${BASE_URL}/api/monthly-view?${query.toString()}`, { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
}

/** The month on show: each param when valid, else today's. */
function resolveMonth(searchParams: SearchParams, now: Date) {
  const year = Number(searchParams.year);
  const month = Number(searchParams.month);
  return {
    year: searchParams.year && Number.isInteger(year) ? year : now.getFullYear(),
    month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : now.getMonth() + 1,
  };
}

export default async function CategoriesPage({ searchParams }: { searchParams: SearchParams }) {
  const { year, month } = resolveMonth(searchParams, new Date());
  const [categories, entries] = await Promise.all([getCategories(), getMonthEntries(year, month)]);

  return <CategoriesScreen categories={categories} year={year} month={month} entries={entries} />;
}
