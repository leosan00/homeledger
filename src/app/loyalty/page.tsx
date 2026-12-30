import { cookies } from "next/headers";
import { LoyaltyPageClient } from "@/components/loyalty/LoyaltyPageClient";
import type { LoyaltyOverviewData } from "@/components/loyalty/loyaltyOverview.types";

const BASE = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

async function getOverview(personId: string): Promise<LoyaltyOverviewData> {
  const now = new Date();
  const url = new URL(`${BASE}/api/loyalty/overview`);
  url.searchParams.set("year", String(now.getFullYear()));
  url.searchParams.set("month", String(now.getMonth() + 1));
  if (personId) url.searchParams.set("personId", personId);
  const res = await fetch(url.toString(), { cache: "no-store" });
  const empty: LoyaltyOverviewData = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    usdBrlRate: 0,
    estimatedTotal: 0,
    programs: [],
    cardAccrual: [],
    expiry: null,
    recent: [],
    transfers: [],
  };
  if (!res.ok) return empty;
  const data = await res.json();
  return data.overview ?? empty;
}

export default async function LoyaltyPage() {
  const cookieStore = await cookies();
  const personId = cookieStore.get("global-person-id")?.value ?? "";
  const overview = await getOverview(personId);
  return <LoyaltyPageClient overview={overview} personId={personId || undefined} />;
}
