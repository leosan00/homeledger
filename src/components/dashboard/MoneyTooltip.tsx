"use client";

import { type ChartConfig, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { formatBRL } from "@/lib/money";

type Props = {
  config: ChartConfig;
  /** Label shown above the rows; defaults to the hovered category (e.g. the month). */
  labelFormatter?: (label: string) => string;
  hideLabel?: boolean;
};

/** shadcn chart tooltip whose rows read "Series ........ R$ 1.234,56". */
export function MoneyTooltip({ config, labelFormatter, hideLabel }: Props) {
  return (
    <ChartTooltip
      cursor={{ fill: "hsl(var(--accent) / 0.5)" }}
      content={(props) => (
        <ChartTooltipContent
          active={props.active}
          label={props.label}
          // Stacked per-person charts carry a series for everyone; list only who has an amount.
          payload={props.payload?.filter((item) => item.value != null && Number(item.value) !== 0)}
          hideLabel={hideLabel}
          labelFormatter={labelFormatter ? (label) => labelFormatter(String(label)) : undefined}
          formatter={(value, name, item) => (
            <div className="flex w-full items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                style={{ background: item.color ?? item.payload?.fill }}
              />
              <span className="text-muted-foreground">
                {config[String(name)]?.label ?? String(name)}
              </span>
              <span className="ml-auto pl-4 font-medium tabular-nums text-foreground">
                {formatBRL(Number(value))}
              </span>
            </div>
          )}
        />
      )}
    />
  );
}
