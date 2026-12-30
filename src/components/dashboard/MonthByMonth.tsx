"use client";

import { useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, ReferenceArea, XAxis, YAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import type { MonthSummary } from "@/domain/services/AnnualReport";
import { formatThousands } from "@/lib/money";
import { MONTHS_LONG, MONTHS_SHORT } from "@/lib/months";
import { cn } from "@/lib/utils";
import { ChartPrivacyPlaceholder } from "./ChartPrivacyPlaceholder";
import { MoneyTooltip } from "./MoneyTooltip";
import { PersonLegend } from "./PersonLegend";
import { type PersonSeries, seriesWithData, splitByPerson } from "./personSeries";
import { useMoney } from "./useMoney";

type Props = {
  year: number;
  months: MonthSummary[];
  totals: { income: number; expenses: number; balance: number };
  highlightMonth: number | null;
  /** Household view: stack each bar by person. Null keeps one series. */
  series?: PersonSeries[] | null;
};

type View = "chart" | "list";

export function MonthByMonth({ year, months, totals, highlightMonth, series = null }: Props) {
  const [view, setView] = useState<View>("chart");

  return (
    <section aria-labelledby="month-by-month-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <div className="flex flex-1 basis-48 flex-col gap-0.5">
          <h3
            id="month-by-month-title"
            className="text-[15px] font-semibold tracking-tight sm:text-base"
          >
            Mês a mês · {year}
          </h3>
          <span className="hidden text-[13px] text-muted-foreground sm:block">
            Receitas, despesas e saldo de cada mês
          </span>
        </div>
        <fieldset className="flex gap-0.5 rounded-[10px] border border-border bg-surface-2 p-[3px] text-[13px]">
          <legend className="sr-only">Visualização</legend>
          {(["chart", "list"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "h-[34px] rounded-[7px] px-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-[30px]",
                view === v
                  ? "bg-card font-semibold text-foreground shadow-sm shadow-black/10"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v === "chart" ? "Gráfico" : "Lista"}
            </button>
          ))}
        </fieldset>
      </div>

      {view === "chart" ? (
        <MonthChart months={months} highlightMonth={highlightMonth} series={series} />
      ) : (
        <MonthTable year={year} months={months} totals={totals} highlightMonth={highlightMonth} />
      )}
    </section>
  );
}

const balanceConfig = { label: "Saldo", color: "hsl(var(--foreground))" };

const monthChartConfig = {
  income: { label: "Receitas", color: "hsl(var(--primary))" },
  expenses: { label: "Despesas", color: "hsl(var(--chart-expense))" },
  balance: balanceConfig,
} satisfies ChartConfig;

type MonthRow = Record<string, string | number | null>;

function buildMonthRows(months: MonthSummary[], series: PersonSeries[] | null): MonthRow[] {
  return months.map((m) => ({
    month: MONTHS_SHORT[m.month - 1],
    monthLong: MONTHS_LONG[m.month - 1],
    income: m.income,
    expenses: m.expenses,
    balance: m.income || m.expenses ? m.balance : null,
    ...(series ? splitByPerson(m.income, m.incomeByPerson, series, "inc_") : {}),
    ...(series ? splitByPerson(m.expenses, m.expensesByPerson, series, "exp_") : {}),
  }));
}

function personMonthConfig(series: PersonSeries[]): ChartConfig {
  const config: ChartConfig = { balance: balanceConfig };
  for (const s of series) {
    config[`inc_${s.key}`] = { label: `${s.name} · receitas`, color: s.colors.income };
    config[`exp_${s.key}`] = { label: `${s.name} · despesas`, color: s.colors.expense };
  }
  return config;
}

function MonthChart({
  months,
  highlightMonth,
  series,
}: {
  months: MonthSummary[];
  highlightMonth: number | null;
  series: PersonSeries[] | null;
}) {
  const { hidden } = useMoney();
  if (hidden) return <ChartPrivacyPlaceholder height={240} />;

  const data = buildMonthRows(months, series);
  const people = series ? seriesWithData(series, data, ["inc_", "exp_"]) : null;
  const config = people ? personMonthConfig(people) : monthChartConfig;
  const highlight = highlightMonth ? MONTHS_SHORT[highlightMonth - 1] : null;
  const longOf = (short: string) => String(data.find((d) => d.month === short)?.monthLong ?? short);

  return (
    // Same figures as the "Lista" view, which screen readers get as a real table.
    <figure aria-hidden="true" className="m-0 flex flex-col gap-2 animate-fade-in">
      {people && (
        <PersonLegend
          series={people}
          metrics={["income", "expense"]}
          note="Verde: receitas · vermelho: despesas · tracejado: saldo"
        />
      )}
      <ChartContainer config={config} className="aspect-auto h-[200px] w-full sm:h-[260px]">
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barGap={2}>
          <CartesianGrid vertical={false} />
          {highlight && (
            <ReferenceArea
              x1={highlight}
              x2={highlight}
              fill="hsl(var(--accent))"
              fillOpacity={0.6}
            />
          )}
          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={0}
            tick={({ x, y, payload }) => (
              <text
                x={x}
                y={y}
                dy={12}
                textAnchor="middle"
                className={cn(
                  "fill-muted-foreground text-[10px] sm:text-xs",
                  payload.value === highlight && "fill-foreground font-bold",
                )}
              >
                {payload.value}
              </text>
            )}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={36}
            tickFormatter={(v: number) => formatThousands(v)}
          />
          <MoneyTooltip config={config} labelFormatter={longOf} />
          {!people && (
            <ChartLegend content={<ChartLegendContent />} verticalAlign="top" itemSorter={null} />
          )}
          {people ? (
            people.map((s) => (
              <Bar
                key={`inc_${s.key}`}
                dataKey={`inc_${s.key}`}
                stackId="income"
                fill={s.colors.income}
                maxBarSize={16}
              />
            ))
          ) : (
            <Bar
              dataKey="income"
              fill="var(--color-income)"
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
            />
          )}
          {people ? (
            people.map((s) => (
              <Bar
                key={`exp_${s.key}`}
                dataKey={`exp_${s.key}`}
                stackId="expenses"
                fill={s.colors.expense}
                maxBarSize={16}
              />
            ))
          ) : (
            <Bar
              dataKey="expenses"
              fill="var(--color-expenses)"
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
            />
          )}
          <Line
            dataKey="balance"
            type="monotone"
            stroke="var(--color-balance)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            dot={{ r: 2.5, fill: "var(--color-balance)" }}
            activeDot={{ r: 4 }}
            connectNulls={false}
          />
        </ComposedChart>
      </ChartContainer>
      <figcaption className="text-[11px] text-muted-foreground sm:text-xs">
        Eixo em milhares de reais. Passe o mouse ou toque num mês para ver os valores.
      </figcaption>
    </figure>
  );
}

function MonthTable({ year, months, totals, highlightMonth }: Props) {
  const { signed } = useMoney();
  return (
    <div className="overflow-x-auto animate-fade-in">
      <table className="w-full min-w-[340px] border-separate border-spacing-0 text-xs sm:text-sm">
        <caption className="sr-only">Receitas, despesas e saldo por mês em {year}</caption>
        <thead>
          <tr className="text-[11px] text-muted-foreground sm:text-xs">
            <th
              scope="col"
              className="border-b border-border py-2 pr-2 text-left font-medium sm:px-2.5"
            >
              Mês
            </th>
            <th scope="col" className="border-b border-border px-2 py-2 text-right font-medium">
              Receitas
            </th>
            <th scope="col" className="border-b border-border px-2 py-2 text-right font-medium">
              Despesas
            </th>
            <th
              scope="col"
              className="border-b border-border py-2 pl-2 text-right font-medium sm:px-2.5"
            >
              Saldo
            </th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => {
            const current = m.month === highlightMonth;
            const cell = cn(
              "border-b border-border py-2.5 tabular-nums",
              current && "bg-accent font-semibold",
            );
            return (
              <tr key={m.month}>
                <th
                  scope="row"
                  className={cn(
                    cell,
                    "pr-2 text-left font-normal sm:px-2.5",
                    current && "font-semibold",
                  )}
                >
                  <span className="sm:hidden">{MONTHS_SHORT[m.month - 1]}</span>
                  <span className="hidden sm:inline">
                    {MONTHS_LONG[m.month - 1]}
                    {current && " · atual"}
                  </span>
                </th>
                <td className={cn(cell, "px-2 text-right text-income")}>
                  {signed(m.income, "income")}
                </td>
                <td className={cn(cell, "px-2 text-right")}>{signed(m.expenses, "expense")}</td>
                <td className={cn(cell, "pl-2 text-right font-semibold sm:px-2.5")}>
                  {signed(m.balance, "balance")}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="font-bold">
            <th scope="row" className="pt-3 pr-2 text-left sm:px-2.5">
              Total {year}
            </th>
            <td className="px-2 pt-3 text-right tabular-nums text-income">
              {signed(totals.income, "income")}
            </td>
            <td className="px-2 pt-3 text-right tabular-nums">
              {signed(totals.expenses, "expense")}
            </td>
            <td className="pt-3 pl-2 text-right tabular-nums sm:px-2.5">
              {signed(totals.balance, "balance")}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
