import { cookies } from "next/headers";
import { TransactionPageClient } from "@/components/transactions/TransactionPageClient";

type Person = { id: string; name: string };
type Category = { id: string; name: string; parentId: string | null };
type CreditCard = {
  id: string;
  name: string;
  closureDay: number | null;
};

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

async function getPeople(): Promise<Person[]> {
  const res = await fetch(`${BASE_URL}/api/people`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data.people;
}

async function getCategories(): Promise<Category[]> {
  const res = await fetch(`${BASE_URL}/api/categories`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data.categories;
}

async function getCreditCards(): Promise<CreditCard[]> {
  const res = await fetch(`${BASE_URL}/api/credit-cards`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data.cards;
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

type SearchParams = {
  year?: string;
  month?: string;
  /** "1" opens the new-transaction form (the mobile "+" tab and ⌘K link here). */
  new?: string;
};

export default async function TransactionsPage({ searchParams }: { searchParams: SearchParams }) {
  const now = new Date();
  const globalPersonId = cookies().get("global-person-id")?.value ?? "";
  const year = searchParams.year ? parseInt(searchParams.year, 10) : now.getUTCFullYear();
  const month = searchParams.month ? parseInt(searchParams.month, 10) : now.getUTCMonth() + 1;

  const [people, categories, creditCards, { transactions, installments }] = await Promise.all([
    getPeople(),
    getCategories(),
    getCreditCards(),
    getMonthlyView(year, month, globalPersonId || undefined),
  ]);

  return (
    <TransactionPageClient
      year={year}
      month={month}
      people={people}
      currentPersonId={globalPersonId}
      categories={categories}
      creditCards={creditCards}
      transactions={transactions}
      installments={installments}
      openNewTransaction={searchParams.new === "1"}
    />
  );
}
