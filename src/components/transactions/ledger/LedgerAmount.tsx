"use client";

import { useMoney } from "@/components/dashboard/useMoney";
import { cn } from "@/lib/utils";
import type { LedgerRow } from "../ledgerRows";

const STYLE: Record<
  LedgerRow["type"],
  { kind: "income" | "expense" | "balance"; className: string }
> = {
  INCOME: { kind: "income", className: "text-income" },
  EXPENSE: { kind: "expense", className: "text-foreground" },
  INVESTMENT: { kind: "balance", className: "text-[hsl(var(--chart-investment))]" },
};

/** Signed amount: income "+" in green, expenses "−" in ink, investments unsigned in blue. */
export function LedgerAmount({ row, className }: { row: LedgerRow; className?: string }) {
  const { signed } = useMoney();
  const style = STYLE[row.type];
  return (
    <span
      className={cn("whitespace-nowrap font-semibold tabular-nums", style.className, className)}
    >
      {signed(row.amount, style.kind)}
    </span>
  );
}
