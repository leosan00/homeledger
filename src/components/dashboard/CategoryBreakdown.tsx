"use client";

import { ChartNoAxesColumn } from "lucide-react";
import Link from "next/link";
import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import { formatBRL } from "@/lib/money";
import { cn } from "@/lib/utils";
import { MoneyTooltip } from "./MoneyTooltip";
import { buildCategoryBreakdown, type CategoryShare } from "./monthData";
import { PersonLegend } from "./PersonLegend";
import {
  labelOnTop,
  type PersonSeries,
  seriesWithData,
  splitByPerson,
  topSeriesKey,
} from "./personSeries";
import { useMoney } from "./useMoney";

type Props = {
  transactions: {
    type: string;
    amount: number;
    categoryId: string | null;
    personId?: string | null;
  }[];
  installments?: { amount: number; categoryId: string | null; personId?: string | null }[];
  categories: { id: string; name: string; parentId: string | null }[];
  /** Household view: split each category's bar by person. Null keeps one series. */
  series?: PersonSeries[] | null;
};

export function CategoryBreakdown({
  transactions,
  installments = [],
  categories,
  series = null,
}: Props) {
  const { brl, hidden } = useMoney();
  const rows = buildCategoryBreakdown(transactions, installments, categories);

  return (
    <section aria-labelledby="by-category-title" className="flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3
          id="by-category-title"
          className="text-[15px] font-semibold tracking-tight sm:text-base"
        >
          Despesas por categoria
        </h3>
        <Link
          href="/transactions"
          className="rounded-md text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Ver transações →
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
          <ChartNoAxesColumn className="h-7 w-7 opacity-40" aria-hidden="true" />
          <p className="text-sm">Nenhuma despesa neste mês ainda.</p>
          <Link
            href="/transactions?new=1"
            className="text-sm font-medium text-primary hover:underline"
          >
            Lançar uma despesa
          </Link>
        </div>
      ) : (
        <>
          <ul className={cn("m-0 flex list-none flex-col gap-3 p-0", !hidden && "sr-only")}>
            {rows.map((row) => (
              <li key={row.name} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{row.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">
                  {brl(row.value)}
                  <span className="sr-only"> ({row.pct.toFixed(0)}% do total)</span>
                </span>
              </li>
            ))}
          </ul>
          {!hidden && <CategoryChart rows={rows} series={series} />}
        </>
      )}
    </section>
  );
}

const categoryChartConfig = {
  value: { label: "Despesas", color: "hsl(var(--chart-expense))" },
} satisfies ChartConfig;

const ROW_HEIGHT = 34;
const truncate = (name: string) => (name.length > 14 ? `${name.slice(0, 13)}…` : name);

const valueLabel = (
  <LabelList
    dataKey="label"
    position="right"
    offset={8}
    className="fill-foreground text-[13px] font-semibold tabular-nums"
  />
);
const track = { fill: "hsl(var(--surface-2))", radius: 4 };

function CategoryChart({ rows, series }: { rows: CategoryShare[]; series: PersonSeries[] | null }) {
  const data = rows.map((row, i) => ({
    ...row,
    label: formatBRL(row.value),
    opacity: Math.max(1 - i * 0.1, 0.4),
    ...(series ? splitByPerson(row.value, row.byPerson, series) : {}),
  }));
  const people = series ? seriesWithData(series, data) : null;
  const chartRows = people ? data.map((d) => ({ ...d, top: topSeriesKey(d, people) })) : data;
  const config: ChartConfig = people
    ? Object.fromEntries(people.map((s) => [s.key, { label: s.name, color: s.colors.expense }]))
    : categoryChartConfig;

  return (
    <div aria-hidden="true" className="flex flex-col gap-2.5 animate-fade-in">
      {people && <PersonLegend series={people} metrics={["expense"]} />}
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height: rows.length * ROW_HEIGHT + 8 }}
      >
        <BarChart
          data={chartRows}
          layout="vertical"
          margin={{ top: 0, right: 104, left: 0, bottom: 0 }}
        >
          <XAxis type="number" dataKey="value" hide />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            width={120}
            tick={({ x, y, payload }) => (
              <text x={x} y={y} dy={4} textAnchor="end" className="fill-foreground text-[13px]">
                {truncate(String(payload.value))}
              </text>
            )}
          />
          <MoneyTooltip config={config} />
          {people ? (
            people.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                stackId="category"
                fill={s.colors.expense}
                barSize={14}
                background={i === 0 ? track : undefined}
              >
                <LabelList
                  valueAccessor={labelOnTop(s.key, "label")}
                  position="right"
                  offset={8}
                  className="fill-foreground text-[13px] font-semibold tabular-nums"
                />
              </Bar>
            ))
          ) : (
            <Bar dataKey="value" radius={4} barSize={14} background={track}>
              {data.map((d) => (
                <Cell key={d.name} fill="var(--color-value)" fillOpacity={d.opacity} />
              ))}
              {valueLabel}
            </Bar>
          )}
        </BarChart>
      </ChartContainer>
    </div>
  );
}
