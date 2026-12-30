import { parseCurrencyBR } from "@/lib/utils";
import type { BulkRow } from "./types";

export async function submitPurchase(
  personId: string,
  row: Pick<
    BulkRow,
    "amount" | "numberOfInstallments" | "date" | "categoryId" | "description" | "splits"
  >,
  creditCardId: string,
  billingMonth = "",
): Promise<{ isDuplicate: boolean }> {
  const res = await fetch("/api/installments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      // The API takes one owner or the shares of each person, never both.
      ...(row.splits
        ? {
            splits: row.splits.map((s) => ({
              personId: s.personId,
              amount: parseCurrencyBR(s.amount),
            })),
          }
        : { personId }),
      creditCardId,
      totalAmount: parseCurrencyBR(row.amount),
      numberOfInstallments: parseInt(row.numberOfInstallments, 10),
      purchaseDate: row.date,
      ...(billingMonth ? { billingMonth } : {}),
      categoryId: row.categoryId || null,
      description: row.description,
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Falha ao salvar compra.");
  }
  const data = await res.json();
  return { isDuplicate: Boolean(data.isDuplicate) };
}
