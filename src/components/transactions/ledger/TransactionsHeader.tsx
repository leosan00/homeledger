"use client";

import { ListPlus, Search } from "lucide-react";
import Link from "next/link";
import { useMoney } from "@/components/dashboard/useMoney";
import { MonthNav } from "@/components/monthly-view/MonthNav";
import { cn } from "@/lib/utils";
import { countLabel } from "./LedgerList";

type Totals = { income: number; expenses: number; balance: number };

/** Page title with what the list covers; search and "Lançar vários" on phones, every entry action on desktop. */
export function TransactionsHeader({
  onNew,
  onNewRecurring,
  onToggleSearch,
}: {
  onNew: () => void;
  onNewRecurring: () => void;
  onToggleSearch: () => void;
}) {
  return (
    <header className="flex flex-wrap items-center gap-2.5 lg:gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 className="text-[22px] font-semibold tracking-tight lg:text-2xl">Transações</h1>
        <p className="text-xs text-muted-foreground">
          Compras feitas no mês. Para o que vence em cada fatura, veja Faturas.
        </p>
      </div>
      <button
        type="button"
        onClick={onToggleSearch}
        aria-label="Buscar"
        className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-card lg:hidden"
      >
        <Search className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
      <Link
        href="/transactions/bulk-add"
        aria-label="Lançar vários"
        title="Lançar vários"
        className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-card lg:hidden"
      >
        <ListPlus className="h-[18px] w-[18px]" aria-hidden="true" />
      </Link>
      <div className="hidden items-center gap-2 lg:flex">
        <Link
          href="/transactions/bulk-add"
          className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted"
        >
          Lançar vários
        </Link>
        <button
          type="button"
          onClick={onNewRecurring}
          className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted"
        >
          + Recorrente
        </button>
        <button
          type="button"
          onClick={onNew}
          className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          + Nova transação
        </button>
      </div>
    </header>
  );
}

/** Phones: big month switcher with the entry count. */
export function MobileMonthNav({
  year,
  month,
  count,
}: {
  year: number;
  month: number;
  count: number;
}) {
  return (
    <div className="lg:hidden">
      <MonthNav
        year={year}
        month={month}
        basePath="/transactions"
        subtitle={countLabel(count, count)}
        labelClassName="flex-1 select-none text-center text-[17px] font-semibold leading-tight"
      />
    </div>
  );
}

const CARDS = [
  { label: "Receitas", key: "income", kind: "income", className: "text-income" },
  { label: "Despesas", key: "expenses", kind: "expense", className: "" },
  { label: "Saldo", key: "balance", kind: "balance", className: "" },
] as const;

/**
 * The month's income, expenses and balance. Desktop: three cards under the header. Phones: one
 * compact card with three columns, without "R$" so the amounts fit (the labels say it is money).
 * A negative balance (spent more than came in) reads in red.
 */
export function MonthSummary({ totals }: { totals: Totals }) {
  const { signed } = useMoney();
  return (
    <section
      aria-label="Resumo do mês"
      className="flex rounded-2xl border border-border bg-card px-4 py-3.5 lg:grid lg:grid-cols-3 lg:gap-3 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0"
    >
      {CARDS.map((card, i) => {
        const text = signed(totals[card.key], card.kind);
        return (
          <div
            key={card.key}
            data-summary-card
            className={cn(
              "flex min-w-0 flex-1 flex-col gap-0.5 lg:gap-1 lg:rounded-xl lg:border lg:border-border lg:bg-card lg:px-5 lg:py-4",
              i > 0 && "border-l border-border pl-3 lg:pl-5",
            )}
          >
            <span className="text-xs text-muted-foreground lg:text-[13px]">{card.label}</span>
            <span
              data-summary-value
              className={cn(
                "truncate text-[15px] font-semibold tabular-nums tracking-tight lg:text-[22px]",
                card.className,
                card.key === "balance" && totals.balance < 0 && "text-destructive",
              )}
            >
              <span className="lg:hidden">{text.replace(/R\$\s/, "")}</span>
              <span className="hidden lg:inline">{text}</span>
            </span>
          </div>
        );
      })}
    </section>
  );
}
