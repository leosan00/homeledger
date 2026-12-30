"use client";

import { computeMonthTotals } from "./monthData";
import { useMoney } from "./useMoney";

type Props = {
  transactions: { type: string; amount: number }[];
  installments?: { amount: number }[];
};

/**
 * Income, expenses and balance of the selected month. One strip on desktop; on phones the
 * balance moves first and spans the row, with income and expenses side by side below.
 */
export function MonthBalance({ transactions, installments = [] }: Props) {
  const { signed } = useMoney();
  const t = computeMonthTotals(transactions, installments);

  return (
    <section
      aria-label="Balanço do mês"
      className="grid grid-cols-2 rounded-xl bg-surface-2 sm:grid-cols-3 sm:rounded-[10px]"
    >
      <Cell label="Receitas" className="sm:border-0">
        <span className="text-income">{signed(t.income, "income")}</span>
      </Cell>
      <Cell label="Despesas" className="border-l border-border">
        <span data-stat="monthly-expenses">{signed(t.expenses, "expense")}</span>
      </Cell>
      <Cell
        label="Saldo do mês"
        className="order-first col-span-2 border-b border-border sm:order-none sm:col-span-1 sm:border-b-0 sm:border-l"
        lead
      >
        {signed(t.balance, "balance")}
      </Cell>
    </section>
  );
}

function Cell({
  label,
  children,
  className = "",
  lead,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  lead?: boolean;
}) {
  return (
    <div
      className={`flex min-w-0 flex-col gap-1 px-3.5 py-3 sm:gap-1.5 sm:px-[22px] sm:py-[18px] ${className}`}
    >
      <span className="text-xs text-muted-foreground sm:text-[13px]">{label}</span>
      <span
        className={`font-semibold tracking-tight tabular-nums ${lead ? "text-[26px]" : "text-[13px] sm:text-[26px]"}`}
      >
        {children}
      </span>
    </div>
  );
}
