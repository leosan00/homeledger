import { ArrowDownLeft, ArrowUpRight, CreditCard, Repeat, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LedgerRow } from "../ledgerRows";

function iconFor(row: Pick<LedgerRow, "origin" | "type">) {
  if (row.origin === "card") return CreditCard;
  if (row.origin === "recurring") return Repeat;
  if (row.type === "INCOME") return ArrowDownLeft;
  return row.type === "INVESTMENT" ? TrendingUp : ArrowUpRight;
}

/**
 * Leading tile that tells card purchases, recurring transactions and one-off entries apart. It
 * is decorative: the row's second line says the same in words ("parcela 3 de 10", "recorrente").
 */
export function LedgerKindIcon({
  row,
  className,
}: {
  row: Pick<LedgerRow, "origin" | "type">;
  className?: string;
}) {
  const Icon = iconFor(row);
  return (
    <span
      data-origin={row.origin}
      aria-hidden="true"
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted-foreground",
        row.origin === "single" && row.type === "INCOME" && "text-income",
        className,
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={1.75} />
    </span>
  );
}
