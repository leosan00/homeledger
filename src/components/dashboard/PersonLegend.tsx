import type { Metric, PersonSeries } from "./personSeries";

/**
 * Swatches per person for the household's stacked charts: one per metric the chart draws
 * (e.g. income and expense), in that person's shade of each metric's hue.
 */
export function PersonLegend({
  series,
  metrics = ["income"],
  note,
}: {
  series: PersonSeries[];
  metrics?: Metric[];
  note?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {series.map((s) => (
        <span key={s.key} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-flex gap-0.5">
            {metrics.map((m) => (
              <span
                key={m}
                className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                style={{ background: s.colors[m] }}
              />
            ))}
          </span>
          {s.name}
        </span>
      ))}
      {note && <span className="basis-full sm:basis-auto">{note}</span>}
    </div>
  );
}
