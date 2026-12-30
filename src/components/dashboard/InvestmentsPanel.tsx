"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ReferenceArea, XAxis } from "recharts";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import type { MonthSummary } from "@/domain/services/AnnualReport";
import { formatBRL, formatThousands } from "@/lib/money";
import { MONTHS_LONG, MONTHS_SHORT } from "@/lib/months";
import { ChartPrivacyPlaceholder } from "./ChartPrivacyPlaceholder";
import { MoneyTooltip } from "./MoneyTooltip";
import { Panel, PanelTitle } from "./Panel";
import { PersonLegend } from "./PersonLegend";
import {
  labelOnTop,
  type PersonSeries,
  seriesWithData,
  splitByPerson,
  topSeriesKey,
} from "./personSeries";
import { useMoney } from "./useMoney";

const investmentsChartConfig = {
  investments: { label: "Aporte", color: "hsl(var(--chart-investment))" },
} satisfies ChartConfig;

type Props = {
  year: number;
  months: MonthSummary[];
  totalInvestments: number;
  totalIncome: number;
  /** Month to emphasize (the current one), or null for past/future years. */
  highlightMonth: number | null;
  /** Household view: stack each month's bar by person. Null keeps one series. */
  series?: PersonSeries[] | null;
};

export function InvestmentsPanel({
  year,
  months,
  totalInvestments,
  totalIncome,
  highlightMonth,
  series = null,
}: Props) {
  const { brl, hidden } = useMoney();
  const share = totalIncome > 0 ? (totalInvestments / totalIncome) * 100 : null;
  const best = months.reduce<MonthSummary | null>(
    (top, m) => (m.investments > 0 && (!top || m.investments > top.investments) ? m : top),
    null,
  );

  return (
    <Panel aria-labelledby="investments-title" className="flex-[3_1_520px]">
      <div className="flex flex-col gap-0.5">
        <PanelTitle>
          <span id="investments-title">Investimentos</span>
        </PanelTitle>
        <span className="text-[13px] text-muted-foreground">Aportes feitos ao longo de {year}</span>
      </div>

      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <Figure label="Investido no ano" value={brl(totalInvestments)} large />
        <Figure
          label="Da receita investida"
          value={share === null ? "—" : `${share.toFixed(1).replace(".", ",")}%`}
        />
        <Figure
          label="Maior aporte"
          value={best ? `${MONTHS_SHORT[best.month - 1]} · ${brl(best.investments)}` : "—"}
        />
      </div>

      {hidden ? (
        <ChartPrivacyPlaceholder height={180} />
      ) : (
        <figure className="m-0 flex flex-col gap-1.5">
          <table className="sr-only">
            <caption>Aportes por mês em {year}</caption>
            <tbody>
              {months.map((m) => (
                <tr key={m.month}>
                  <th scope="row">{MONTHS_SHORT[m.month - 1]}</th>
                  <td>{formatBRL(m.investments)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <InvestmentsChart months={months} highlightMonth={highlightMonth} series={series} />
          <figcaption className="text-[11px] text-muted-foreground sm:text-xs">
            Valores em milhares de reais.
          </figcaption>
        </figure>
      )}
    </Panel>
  );
}

function Figure({ label, value, large }: { label: string; value: string; large?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span
        className={`font-semibold tracking-tight tabular-nums ${large ? "text-[26px] sm:text-2xl" : "text-[15px] sm:text-2xl"}`}
      >
        {value}
      </span>
    </div>
  );
}

const totalLabel = (v: unknown) => (Number(v) > 0 ? formatThousands(Number(v)) : "");

function InvestmentsChart({
  months,
  highlightMonth,
  series,
}: {
  months: MonthSummary[];
  highlightMonth: number | null;
  series: PersonSeries[] | null;
}) {
  const data = months.map((m) => ({
    month: MONTHS_SHORT[m.month - 1],
    monthLong: MONTHS_LONG[m.month - 1],
    investments: m.investments,
    investmentsLabel: totalLabel(m.investments),
    ...(series ? splitByPerson(m.investments, m.investmentsByPerson, series) : {}),
  }));
  const people = series ? seriesWithData(series, data) : null;
  const rows = people ? data.map((d) => ({ ...d, top: topSeriesKey(d, people) })) : data;
  const config: ChartConfig = people
    ? Object.fromEntries(people.map((s) => [s.key, { label: s.name, color: s.colors.investment }]))
    : investmentsChartConfig;
  const highlight = highlightMonth ? MONTHS_SHORT[highlightMonth - 1] : null;
  const labelList = (
    <LabelList
      dataKey="investments"
      position="top"
      offset={6}
      className="fill-muted-foreground text-[9px] tabular-nums sm:text-[11px]"
      formatter={totalLabel}
    />
  );

  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      {people && <PersonLegend series={people} metrics={["investment"]} />}
      <ChartContainer config={config} className="aspect-auto h-[170px] w-full sm:h-[210px]">
        <BarChart data={rows} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          {highlight && (
            <ReferenceArea
              x1={highlight}
              x2={highlight}
              fill="hsl(var(--chart-investment) / 0.12)"
              fillOpacity={1}
            />
          )}
          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={0}
            tick={{ fontSize: 11 }}
          />
          <MoneyTooltip
            config={config}
            labelFormatter={(short) => data.find((d) => d.month === short)?.monthLong ?? short}
          />
          {people ? (
            people.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                stackId="investments"
                fill={s.colors.investment}
                maxBarSize={34}
              >
                {/* The month total sits on the topmost drawn segment. */}
                <LabelList
                  valueAccessor={labelOnTop(s.key, "investmentsLabel")}
                  position="top"
                  offset={6}
                  className="fill-muted-foreground text-[9px] tabular-nums sm:text-[11px]"
                />
              </Bar>
            ))
          ) : (
            <Bar
              dataKey="investments"
              fill="var(--color-investments)"
              radius={[4, 4, 0, 0]}
              maxBarSize={34}
            >
              {labelList}
            </Bar>
          )}
        </BarChart>
      </ChartContainer>
    </div>
  );
}
