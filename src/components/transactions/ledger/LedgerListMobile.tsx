"use client";

import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { type LedgerRow, type LedgerSortKey, shortDate } from "../ledgerRows";
import { LedgerAmount } from "./LedgerAmount";
import { LedgerKindIcon } from "./LedgerKindIcon";
import type { LedgerListViewProps } from "./types";

function metaLine(row: LedgerRow, personName: (id: string | null) => string): string {
  const parts: string[] = [];
  if (row.detail?.kind === "installment") {
    const of = row.detail.of ? `/${row.detail.of}` : "";
    parts.push(`Parcela ${row.detail.number}${of}`, row.payment);
  } else {
    if (row.origin === "recurring") parts.push("Recorrente");
    parts.push(row.categoryLabel ?? (row.type === "INCOME" ? "Receita" : "Sem categoria"));
    parts.push(personName(row.personId));
  }
  parts.push(shortDate(row.dateIso));
  return parts.filter(Boolean).join(" · ");
}

function SortButton({
  column,
  label,
  sortKey,
  sortDir,
  onSort,
}: {
  column: LedgerSortKey;
  label: string;
} & Pick<LedgerListViewProps, "sortKey" | "sortDir" | "onSort">) {
  const active = sortKey === column;
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onSort(column)}
      className={cn(
        "h-11 rounded-xl border px-4 text-sm transition-colors",
        active
          ? "border-primary bg-accent font-semibold text-accent-foreground"
          : "border-border bg-card",
      )}
    >
      {label} {active ? (sortDir === "desc" ? "↓" : "↑") : ""}
    </button>
  );
}

export function LedgerListMobile(props: LedgerListViewProps) {
  const { rows, personName, actionsFor, busyKey } = props;
  return (
    <div className="flex flex-col gap-3">
      <fieldset
        aria-label="Ordenar por"
        className="m-0 flex min-w-0 items-center gap-2 border-0 p-0"
      >
        <span className="mr-0.5 text-[13px] text-muted-foreground">Ordenar por</span>
        <SortButton column="date" label="Data" {...props} />
        <SortButton column="amount" label="Valor" {...props} />
      </fieldset>
      <ul className="overflow-hidden rounded-2xl border border-border bg-card">
        {rows.map((row) => (
          <li key={row.key} className="border-t border-border first:border-t-0">
            <DropdownMenu
              align="right"
              className="block w-full"
              items={actionsFor(row)}
              trigger={
                <button
                  type="button"
                  disabled={busyKey === row.key}
                  aria-label={`${row.description}: ações`}
                  className="flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2 text-left transition-colors active:bg-muted disabled:opacity-50"
                >
                  <LedgerKindIcon row={row} className="h-9 w-9 rounded-[10px]" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-sm font-medium">{row.description}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {metaLine(row, personName)}
                    </span>
                  </span>
                  <LedgerAmount row={row} className="text-sm" />
                </button>
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
