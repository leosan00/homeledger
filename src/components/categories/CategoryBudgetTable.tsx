"use client";

import { ChevronRight } from "lucide-react";
import { Fragment } from "react";
import { useMoney } from "@/components/dashboard/useMoney";
import type { CategoryGroupRow } from "@/domain/services/CategoryBudgets";
import { cn } from "@/lib/utils";
import { MonthAmount, UsageBar, UsageLabel } from "./CategoryUsage";

type Props = {
  groups: CategoryGroupRow[];
  monthLabel: string;
  selectedId: string | null;
  expanded: ReadonlySet<string>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
};

/** Desktop: category groups with the month's spending and budget use; a group expands to its subcategories. */
export function CategoryBudgetTable({
  groups,
  monthLabel,
  selectedId,
  expanded,
  onSelect,
  onToggle,
}: Props) {
  const { brl } = useMoney();

  return (
    <section className="hidden min-w-0 overflow-hidden rounded-xl border border-border bg-card lg:block">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-xs font-medium text-muted-foreground [&>th]:border-b [&>th]:border-border [&>th]:px-3.5 [&>th]:py-2 [&>th]:font-medium">
              <th scope="col" className="text-left">
                Categoria
              </th>
              <th scope="col" className="text-right">
                Gasto em {monthLabel}
              </th>
              <th scope="col" className="text-right">
                Orçamento
              </th>
              <th scope="col" className="text-left">
                Uso
              </th>
              <th scope="col">
                <span className="sr-only">Percentual</span>
              </th>
            </tr>
          </thead>
          <tbody className="[&_td]:border-b [&_td]:border-border [&_td]:px-3.5 [&_td]:py-2.5 [&_th]:border-b [&_th]:border-border [&_th]:px-3.5 [&_th]:py-2.5 [&>tr:last-child>*]:border-b-0">
            {groups.map((group) => {
              const open = expanded.has(group.id);
              const selected = selectedId === group.id;
              return (
                <Fragment key={group.id}>
                  <tr
                    className={cn("hover:bg-muted/50", selected && "bg-muted/60")}
                    aria-selected={selected}
                  >
                    <th scope="row" className="text-left font-medium">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggle(group.id)}
                          aria-expanded={open}
                          aria-label={`${open ? "Recolher" : "Expandir"} ${group.name}`}
                          className="grid h-6 w-6 shrink-0 place-items-center rounded text-muted-foreground hover:bg-muted"
                        >
                          <ChevronRight
                            className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-90")}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelect(group.id)}
                          className="truncate text-left hover:underline"
                        >
                          {group.name}
                        </button>
                        <span className="text-xs font-normal text-muted-foreground">
                          {group.children.length}
                        </span>
                      </div>
                    </th>
                    <td className="text-right font-semibold tabular-nums whitespace-nowrap">
                      <MonthAmount row={group} />
                    </td>
                    <td className="text-right tabular-nums whitespace-nowrap text-muted-foreground">
                      {group.budget === null ? "—" : brl(group.budget)}
                    </td>
                    <td className="w-[26%]">
                      <UsageBar group={group} />
                    </td>
                    <td className="text-right">
                      <UsageLabel group={group} />
                    </td>
                  </tr>
                  {open &&
                    group.children.map((child) => (
                      <tr
                        key={child.id}
                        className={cn(
                          "text-[13px] hover:bg-muted/50",
                          selectedId === child.id && "bg-muted/60",
                        )}
                        aria-selected={selectedId === child.id}
                      >
                        <th scope="row" className="text-left font-normal">
                          <button
                            type="button"
                            onClick={() => onSelect(child.id)}
                            className="truncate pl-9 text-left text-muted-foreground hover:text-foreground hover:underline"
                          >
                            {child.name}
                          </button>
                        </th>
                        <td className="text-right tabular-nums whitespace-nowrap text-muted-foreground">
                          <MonthAmount row={child} />
                        </td>
                        <td colSpan={3} />
                      </tr>
                    ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
