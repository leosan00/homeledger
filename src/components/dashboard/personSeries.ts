export type PersonRef = { id: string; name: string };

/** One stacked series per person, plus one for amounts with no person assigned. */
export type Metric = "income" | "expense" | "investment";
export type PersonSeries = { key: string; name: string; colors: Record<Metric, string> };

export const UNASSIGNED_KEY = "p_none";

/**
 * Each metric keeps its own hue (income emerald, expense red, investment blue) and a person
 * varies only the shade: their index maps to the same step of every ramp.
 */
const RAMPS: Record<Metric, string> = {
  income: "person",
  expense: "person-expense",
  investment: "person-invest",
};
const RAMP_SIZE = 4;
const rampColors = (i: number) =>
  Object.fromEntries(
    Object.entries(RAMPS).map(([metric, ramp]) => [
      metric,
      `hsl(var(--${ramp}-${(i % RAMP_SIZE) + 1}))`,
    ]),
  ) as Record<Metric, string>;
const UNASSIGNED = "hsl(var(--chart-unassigned))";
const UNASSIGNED_COLORS: Record<Metric, string> = {
  income: UNASSIGNED,
  expense: UNASSIGNED,
  investment: UNASSIGNED,
};

export const personKey = (id: string) => `p_${id}`;

/**
 * The per-person series to stack, or null when the chart should keep its single series:
 * a person is selected (the data is already theirs) or the household has fewer than two people.
 */
export function buildPersonSeries(people: PersonRef[], selectedPersonId: string) {
  if (selectedPersonId || people.length < 2) return null;
  const series: PersonSeries[] = people.map((p, i) => ({
    key: personKey(p.id),
    name: p.name,
    colors: rampColors(i),
  }));
  series.push({ key: UNASSIGNED_KEY, name: "Sem pessoa", colors: UNASSIGNED_COLORS });
  return series;
}

/**
 * Splits `total` across the series. Anything not attributed to a known person (no person,
 * or a person no longer listed) lands in the "Sem pessoa" series, so the stack adds up to
 * `total`.
 */
export function splitByPerson(
  total: number,
  byPerson: Record<string, number>,
  series: PersonSeries[],
  prefix = "",
): Record<string, number> {
  const out: Record<string, number> = {};
  let attributed = 0;
  for (const s of series) {
    if (s.key === UNASSIGNED_KEY) continue;
    const value = byPerson[s.key.slice(2)] ?? 0;
    out[prefix + s.key] = value;
    attributed += value;
  }
  // Round away float noise so an all-attributed month doesn't draw a sliver.
  out[prefix + UNASSIGNED_KEY] = Math.max(Math.round((total - attributed) * 100) / 100, 0);
  return out;
}

/** Drops series that are zero across every row, so legends list only who has data. */
export function seriesWithData(
  series: PersonSeries[],
  rows: Record<string, unknown>[],
  prefixes: string[] = [""],
): PersonSeries[] {
  return series.filter((s) =>
    rows.some((row) => prefixes.some((p) => Number(row[p + s.key] ?? 0) > 0)),
  );
}

/** Key of the last series with a positive value in `row`: the visible top of its stack. */
export function topSeriesKey(row: Record<string, unknown>, series: PersonSeries[]) {
  for (let i = series.length - 1; i >= 0; i--) {
    if (Number(row[series[i].key] ?? 0) > 0) return series[i].key;
  }
  return null;
}

/**
 * LabelList value accessor for a stacked series: shows `field` only on the row's visible top
 * segment (rows carry it as `top`, from topSeriesKey), so each stack gets one total label.
 */
export function labelOnTop(seriesKey: string, field: string) {
  return (entry: { payload?: unknown }) => {
    const row = (entry.payload ?? {}) as Record<string, unknown>;
    return row.top === seriesKey ? (row[field] as string | number) : "";
  };
}
