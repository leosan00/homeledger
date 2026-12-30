"use client";

import { MoreHorizontal } from "lucide-react";
import { useMoney } from "@/components/dashboard/useMoney";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  describeDetail,
  type LedgerRow,
  type LedgerSortDir,
  type LedgerSortKey,
  shortDate,
} from "../ledgerRows";
import { LedgerAmount } from "./LedgerAmount";
import { LedgerKindIcon } from "./LedgerKindIcon";
import type { LedgerListViewProps } from "./types";

function SortHeader({
  label,
  column,
  sortKey,
  sortDir,
  onSort,
  align = "left",
}: {
  label: string;
  column: LedgerSortKey;
  sortKey: LedgerSortKey;
  sortDir: LedgerSortDir;
  onSort: (key: LedgerSortKey) => void;
  align?: "left" | "right";
}) {
  const active = sortKey === column;
  const arrow = active ? (sortDir === "desc" ? "↓" : "↑") : "";
  return (
    <th
      scope="col"
      aria-sort={active ? (sortDir === "desc" ? "descending" : "ascending") : "none"}
      className={cn("px-3.5 py-1", align === "right" && "text-right")}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          "inline-flex h-7 items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground",
          align === "right" && "w-full justify-end",
        )}
      >
        {label} <span aria-hidden="true">{arrow}</span>
      </button>
    </th>
  );
}

function CategoryPill({ row }: { row: LedgerRow }) {
  const label = row.type === "INCOME" && !row.categoryLabel ? "Receita" : row.categoryLabel;
  return (
    <span
      className={cn(
        "inline-block max-w-full truncate rounded-full px-2 py-0.5 text-xs",
        row.type === "INCOME" ? "bg-accent text-accent-foreground" : "bg-surface-2",
        !label && "text-muted-foreground",
      )}
    >
      {label ?? "Sem categoria"}
    </span>
  );
}

function DesktopRow({
  row,
  personName,
  actionsFor,
  busyKey,
}: { row: LedgerRow } & Pick<LedgerListViewProps, "personName" | "actionsFor" | "busyKey">) {
  const { brl } = useMoney();
  const items = actionsFor(row);
  const primary = items[0]?.variant === "destructive" ? undefined : items[0];
  const detail = describeDetail(row.detail, brl);
  const cell = "border-b border-border px-3.5 py-[11px] align-middle";
  return (
    <tr
      onClick={primary ? () => primary.onClick() : undefined}
      className={cn("group transition-colors hover:bg-background", primary && "cursor-pointer")}
    >
      <td className={cn(cell, "whitespace-nowrap text-muted-foreground tabular-nums")}>
        {shortDate(row.dateIso)}
      </td>
      <td className={cn(cell, "min-w-0")}>
        <span className="flex items-center gap-3">
          <LedgerKindIcon row={row} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="font-medium">{row.description}</span>
            {detail && <span className="text-xs text-muted-foreground tabular-nums">{detail}</span>}
          </span>
        </span>
      </td>
      <td className={cell}>
        <CategoryPill row={row} />
      </td>
      <td className={cn(cell, "whitespace-nowrap")}>{personName(row.personId)}</td>
      <td className={cn(cell, "whitespace-nowrap text-muted-foreground")}>{row.payment}</td>
      <td className={cn(cell, "text-right")}>
        <LedgerAmount row={row} />
      </td>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: only stops the row's mouse shortcut. */}
      <td className={cn(cell, "w-10 pl-0 text-right")} onClick={(e) => e.stopPropagation()}>
        <DropdownMenu
          align="right"
          items={items}
          trigger={
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-muted-foreground"
              aria-label="Ações"
              disabled={busyKey === row.key}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          }
        />
      </td>
    </tr>
  );
}

export function LedgerTableDesktop(props: LedgerListViewProps) {
  const { rows, sortKey, sortDir, onSort } = props;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="text-left">
            <SortHeader label="Data" column="date" {...{ sortKey, sortDir, onSort }} />
            <th scope="col" className="px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Descrição
            </th>
            <th scope="col" className="w-36 px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Categoria
            </th>
            <th scope="col" className="px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Pessoa
            </th>
            <th scope="col" className="px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Pagamento
            </th>
            <SortHeader
              label="Valor"
              column="amount"
              align="right"
              {...{ sortKey, sortDir, onSort }}
            />
            <th scope="col" className="w-10">
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody className="[&_tr:last-child_td]:border-b-0">
          {rows.map((row) => (
            <DesktopRow key={row.key} row={row} {...props} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
