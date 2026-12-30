import { cookies } from "next/headers";
import { CreditCardList } from "@/components/credit-cards/CreditCardList";
import type {
  CreditCardItem,
  LoyaltyProgramOption,
} from "@/components/credit-cards/creditCard.types";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

async function getList<T>(path: string, key: string): Promise<T[]> {
  const res = await fetch(`${BASE_URL}${path}`, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return data[key] ?? [];
}

export default async function CreditCardsPage() {
  const personId = cookies().get("global-person-id")?.value ?? "";
  const [cards, programs] = await Promise.all([
    getList<CreditCardItem>("/api/credit-cards", "cards"),
    getList<LoyaltyProgramOption>("/api/loyalty/programs", "programs"),
  ]);
  return (
    <CreditCardList
      initialCards={cards}
      loyaltyPrograms={programs.map((p) => ({ id: p.id, name: p.name }))}
      personId={personId}
    />
  );
}
