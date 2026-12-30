"use client";

import type { AnnualReportResult } from "@/domain/services/AnnualReport";
import { MONTHS_SHORT } from "@/lib/months";
import { buildAnnualSummary } from "./annualSummary";
import { Panel, PanelTitle } from "./Panel";
import { useMoney } from "./useMoney";

function formatPercent(rate: number) {
  return `${(rate * 100).toFixed(1).replace(".", ",")}%`;
}

export function AnnualSummaryPanel({ report }: { report: AnnualReportResult }) {
  const { brl, signed } = useMoney();
  const s = buildAnnualSummary(report);

  return (
    <Panel aria-labelledby="annual-summary-title" className="flex-[2_1_300px]">
      <PanelTitle>
        <span id="annual-summary-title">Resumo de {report.year}</span>
      </PanelTitle>

      {/* Phone: the year's balance leads; desktop keeps it in the ledger below. */}
      <div className="flex flex-col gap-1 sm:hidden">
        <span className="text-[13px] text-muted-foreground">Saldo do ano</span>
        <span className="text-[30px] font-semibold tracking-tight tabular-nums">
          {signed(s.balance, "balance")}
        </span>
      </div>

      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 border-t border-border pt-3 text-sm sm:border-0 sm:pt-0">
        <dt className="text-muted-foreground">Receitas</dt>
        <dd className="text-right font-semibold tabular-nums text-income">
          {signed(s.totalIncome, "income")}
        </dd>
        <dt className="text-muted-foreground">Despesas</dt>
        <dd className="text-right font-semibold tabular-nums">
          {signed(s.totalExpenses, "expense")}
        </dd>
        <dt className="hidden border-t border-border pt-3 text-muted-foreground sm:block">
          Saldo do ano
        </dt>
        <dd className="hidden border-t border-border pt-3 text-right text-base font-bold tabular-nums sm:block">
          {signed(s.balance, "balance")}
        </dd>
        <dt className="text-muted-foreground">Despesa média por mês</dt>
        <dd className="text-right font-medium tabular-nums">{brl(s.averageMonthlyExpense)}</dd>
        <dt className="text-muted-foreground">Maior gasto</dt>
        <dd className="text-right font-medium tabular-nums">
          {s.highestExpenseMonth
            ? `${MONTHS_SHORT[s.highestExpenseMonth.month - 1]} · ${brl(s.highestExpenseMonth.amount)}`
            : "—"}
        </dd>
        <dt className="text-muted-foreground">Quanto sobrou da receita</dt>
        <dd className="text-right font-medium tabular-nums">
          {s.savingsRate === null ? "—" : formatPercent(s.savingsRate)}
        </dd>
      </dl>
    </Panel>
  );
}
