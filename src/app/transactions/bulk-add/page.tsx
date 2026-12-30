import { ArrowLeft } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { BulkAddClient } from "@/components/transactions/bulk-add/BulkAddClient";

type Person = { id: string; name: string };
type Category = { id: string; name: string; parentId: string | null };
type CreditCard = { id: string; name: string; closureDay: number | null };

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

export default async function BulkAddPage() {
  const globalPersonId = cookies().get("global-person-id")?.value ?? "";

  const [people, categories, creditCards] = await Promise.all([
    getPeople(),
    getCategories(),
    getCreditCards(),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link
          href="/transactions"
          className="inline-flex w-fit items-center gap-1 rounded-sm text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Transações
        </Link>
        <h1 className="text-[22px] font-semibold tracking-tight lg:text-2xl">Lançar vários</h1>
        <p className="text-xs text-muted-foreground lg:text-[13px]">
          Preencha uma linha por lançamento. Os valores padrão valem para as linhas novas.
        </p>
      </header>
      <BulkAddClient
        people={people}
        categories={categories}
        creditCards={creditCards}
        defaultPersonId={globalPersonId}
      />
    </div>
  );
}
