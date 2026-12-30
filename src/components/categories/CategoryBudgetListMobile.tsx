"use client";

import { ChevronRight, Pencil } from "lucide-react";
import { useMoney } from "@/components/dashboard/useMoney";
import type { CategoryGroupRow } from "@/domain/services/CategoryBudgets";
import { cn } from "@/lib/utils";
import { MonthAmount, UsageBar, UsageLabel } from "./CategoryUsage";

type Props = {
  groups: CategoryGroupRow[];
  expanded: ReadonlySet<string>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
};

function childCountLabel(count: number): string {
  if (count === 0) return "Sem subcategorias";
  return `${count} ${count === 1 ? "subcategoria" : "subcategorias"}`;
}

/** Second line of a group: its budget use, or how many subcategories it has when it has no budget. */
function GroupDetail({ group }: { group: CategoryGroupRow }) {
  const { brl } = useMoney();
  if (group.budget === null) {
    return (
      <span className="truncate text-xs text-muted-foreground">
        {childCountLabel(group.children.length)} · sem orçamento
      </span>
    );
  }
  return (
    <>
      <UsageBar group={group} />
      <span className="flex items-center justify-between gap-3">
        <span className="truncate text-xs tabular-nums text-muted-foreground">
          de {brl(group.budget)}
        </span>
        <UsageLabel group={group} />
      </span>
    </>
  );
}

/** Subcategories (tap to edit) and, last, the way to edit the group itself. */
function GroupChildren({
  group,
  onSelect,
}: {
  group: CategoryGroupRow;
  onSelect: (id: string) => void;
}) {
  return (
    <ul className="border-t border-border bg-muted/40 py-1">
      {group.children.map((child) => (
        <li key={child.id}>
          <button
            type="button"
            onClick={() => onSelect(child.id)}
            className="flex min-h-11 w-full items-center gap-3 py-2 pl-10 pr-3.5 text-left text-sm transition-colors active:bg-muted"
          >
            <span className="min-w-0 flex-1 truncate">{child.name}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              <MonthAmount row={child} />
            </span>
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={() => onSelect(group.id)}
          aria-label={`Editar grupo ${group.name}`}
          className="flex min-h-11 w-full items-center gap-2 py-2 pl-10 pr-3.5 text-left text-sm font-medium text-primary transition-colors active:bg-muted"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Editar grupo
        </button>
      </li>
    </ul>
  );
}

/** Phones: category groups as tall rows; tapping one shows its subcategories. */
export function CategoryBudgetListMobile({ groups, expanded, onSelect, onToggle }: Props) {
  return (
    <ul
      aria-label="Categorias"
      className="overflow-hidden rounded-2xl border border-border bg-card lg:hidden"
    >
      {groups.map((group) => {
        const open = expanded.has(group.id);
        return (
          <li key={group.id} className="border-t border-border first:border-t-0">
            <button
              type="button"
              onClick={() => onToggle(group.id)}
              aria-expanded={open}
              className="flex min-h-[60px] w-full items-start gap-2.5 px-3.5 py-3 text-left transition-colors active:bg-muted"
            >
              <ChevronRight
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                  open && "rotate-90",
                )}
                aria-hidden="true"
              />
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex items-baseline gap-3">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{group.name}</span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    <MonthAmount row={group} />
                  </span>
                </span>
                <GroupDetail group={group} />
              </span>
            </button>
            {open && <GroupChildren group={group} onSelect={onSelect} />}
          </li>
        );
      })}
    </ul>
  );
}
