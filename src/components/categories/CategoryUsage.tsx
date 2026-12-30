import { useMoney } from "@/components/dashboard/useMoney";
import type { CategoryGroupRow } from "@/domain/services/CategoryBudgets";
import { cn } from "@/lib/utils";

/** The month's spending, or what came in (green, "+") for a category with income and no spending. */
export function MonthAmount({ row }: { row: { spent: number; received: number } }) {
  const { brl } = useMoney();
  if (row.spent === 0 && row.received > 0) {
    return <span className="text-income">+{brl(row.received)}</span>;
  }
  return <>{brl(row.spent)}</>;
}

/** Budget use as a bar; nothing without a budget. */
export function UsageBar({ group }: { group: CategoryGroupRow }) {
  if (group.budget === null) return null;
  const width = group.usagePct === null ? 100 : Math.min(group.usagePct, 100);
  return (
    <span className="block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
      <span
        className={cn("block h-full", group.overBudget ? "bg-destructive" : "bg-primary")}
        style={{ width: `${width}%` }}
      />
    </span>
  );
}

/** Budget use as a percentage, a warning pill when over it; nothing without a budget. */
export function UsageLabel({ group }: { group: CategoryGroupRow }) {
  if (group.budget === null) return null;
  if (group.overBudget) {
    return (
      <span className="whitespace-nowrap rounded-full bg-warning-bg px-2 py-0.5 text-xs text-warning">
        {group.usagePct === null ? "acima" : `${group.usagePct}% · acima`}
      </span>
    );
  }
  return (
    <span className="text-[13px] tabular-nums text-muted-foreground">{group.usagePct ?? 0}%</span>
  );
}
