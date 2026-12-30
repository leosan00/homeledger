"use client";

import { MoreHorizontal, Search } from "lucide-react";
import { useState } from "react";
import { useMoney } from "@/components/dashboard/useMoney";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { BillEntry, BillInstallmentItem } from "./BillView.types";
import { billCsvFileName, buildBillCsv, downloadCsv } from "./billCsv";
import { type BillSortDir, type BillSortKey, filterAndSortBillRows } from "./billRows";

const MONTHS_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

/** "19 dez" from an ISO date. */
function shortDate(iso: string): string {
  const [, m, d] = iso.slice(0, 10).split("-");
  return `${d} ${MONTHS_SHORT[Number(m) - 1]}`;
}

const CELL =
  "border-t border-border px-2 py-2.5 align-middle first:pl-4 last:pr-4 lg:px-[7px] lg:first:pl-5 lg:last:pr-5";
const DESKTOP_ONLY = "hidden lg:table-cell";

type Row = {
  key: string;
  dateIso: string;
  description: string;
  detail: string | null;
  category: string | null;
  amount: string;
  /** Signed amount for sorting: refunds are negative. */
  value: number;
  isRefund: boolean;
  busy: boolean;
  actions: { label: string; onClick: () => void; variant?: "destructive" }[];
};

function CategoryPill({ label }: { label: string | null }) {
  return (
    <span
      className={cn(
        "inline-block max-w-full truncate rounded-full bg-surface-2 px-2 py-0.5 text-xs",
        !label && "text-muted-foreground",
      )}
    >
      {label ?? "Sem categoria"}
    </span>
  );
}

function BillRow({ row }: { row: Row }) {
  const mobileMeta = [shortDate(row.dateIso), row.category, row.detail].filter(Boolean).join(" · ");
  return (
    <tr className={cn("text-sm transition-colors hover:bg-background", row.busy && "opacity-50")}>
      <td
        className={cn(CELL, DESKTOP_ONLY, "whitespace-nowrap text-muted-foreground tabular-nums")}
      >
        {shortDate(row.dateIso)}
      </td>
      <td className={cn(CELL, "max-w-0")}>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-medium">{row.description}</span>
          <span className="truncate text-xs text-muted-foreground tabular-nums lg:hidden">
            {mobileMeta}
          </span>
          {row.detail && (
            <span className="hidden truncate text-xs text-muted-foreground tabular-nums lg:block">
              {row.detail}
            </span>
          )}
        </span>
      </td>
      <td className={cn(CELL, DESKTOP_ONLY, "max-w-0")}>
        <CategoryPill label={row.category} />
      </td>
      <td
        className={cn(
          CELL,
          "whitespace-nowrap text-right font-semibold tabular-nums",
          row.isRefund && "text-income",
        )}
      >
        {row.amount}
      </td>
      <td className={cn(CELL, "w-9 text-right")}>
        <DropdownMenu
          align="right"
          items={row.actions}
          trigger={
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-muted-foreground"
              aria-label={`Ações de ${row.description}`}
              disabled={row.busy}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          }
        />
      </td>
    </tr>
  );
}

function SortHeader({
  label,
  column,
  sortKey,
  sortDir,
  onSort,
  className,
}: {
  label: string;
  column: BillSortKey;
  sortKey: BillSortKey;
  sortDir: BillSortDir;
  onSort: (key: BillSortKey) => void;
  className?: string;
}) {
  const active = sortKey === column;
  const arrow = active ? (sortDir === "desc" ? "↓" : "↑") : "";
  return (
    <th
      scope="col"
      aria-sort={active ? (sortDir === "desc" ? "descending" : "ascending") : "none"}
      className={cn(CELL, "py-1 font-medium", className)}
    >
      <button
        type="button"
        onClick={() => onSort(column)}
        className={cn(
          "inline-flex h-7 items-center gap-1 text-xs font-medium hover:text-foreground",
          active && "text-foreground",
        )}
      >
        {label} <span aria-hidden="true">{arrow}</span>
      </button>
    </th>
  );
}

/** Phones have no column headers: sort with two chips. */
function MobileSort({
  sortKey,
  sortDir,
  onSort,
}: {
  sortKey: BillSortKey;
  sortDir: BillSortDir;
  onSort: (key: BillSortKey) => void;
}) {
  return (
    <fieldset
      aria-label="Ordenar por"
      className="m-0 flex items-center gap-2 border-0 p-0 lg:hidden"
    >
      {(
        [
          ["date", "Data"],
          ["amount", "Valor"],
        ] as const
      ).map(([column, label]) => {
        const active = sortKey === column;
        return (
          <button
            key={column}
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
      })}
    </fieldset>
  );
}

function installmentDetail(inst: BillInstallmentItem, person: string | null): string | null {
  const parts: string[] = [];
  if (inst.numberOfInstallments > 1)
    parts.push(`parcela ${inst.installmentNumber} de ${inst.numberOfInstallments}`);
  if (person) parts.push(person);
  return parts.length > 0 ? parts.join(" · ") : null;
}

/**
 * One card's bill when open: its actions (export, mark as paid, undo payment), every
 * installment and refund, and the total.
 */
export function CardInstallmentTable({
  entry,
  year,
  month,
  personMap,
  categoryMap,
  showPerson,
  onEdit,
  onDelete,
  deletingId,
  onDeleteRefund,
  deletingRefundId,
  paying,
  unpaying,
  onPay,
  onUnpay,
}: {
  entry: BillEntry;
  year: number;
  month: number;
  personMap: Map<string, string>;
  categoryMap: Map<string, string>;
  /** Show whose each entry is (when the screen is not filtered to one person). */
  showPerson: boolean;
  onEdit: (purchaseId: string) => void;
  onDelete: (purchaseId: string) => void;
  deletingId: string | null;
  onDeleteRefund: (refundId: string) => void;
  deletingRefundId: string | null;
  paying: boolean;
  unpaying: boolean;
  onPay: () => void;
  onUnpay: () => void;
}) {
  const { brl, signed } = useMoney();
  const person = (id: string) => (showPerson ? (personMap.get(id) ?? null) : null);
  const category = (id: string | null) => (id ? (categoryMap.get(id) ?? null) : null);

  const rows: Row[] = [
    ...entry.installments.map((inst) => {
      const busy = deletingId === inst.creditCardPurchaseId;
      return {
        key: inst.id,
        dateIso: inst.purchaseDate,
        description: inst.purchaseDescription || "Sem descrição",
        detail: installmentDetail(inst, person(inst.personId)),
        category: category(inst.categoryId),
        amount: signed(inst.amount, "expense"),
        value: inst.amount,
        isRefund: false,
        busy,
        actions: [
          { label: "Editar compra", onClick: () => onEdit(inst.creditCardPurchaseId) },
          {
            label: busy ? "Excluindo…" : "Excluir compra",
            onClick: () => onDelete(inst.creditCardPurchaseId),
            variant: "destructive" as const,
          },
        ],
      };
    }),
    ...entry.refunds.map((refund) => {
      const busy = deletingRefundId === refund.id;
      return {
        key: refund.id,
        dateIso: refund.refundDate,
        description: refund.description || "Estorno",
        detail: ["Estorno", person(refund.personId)].filter(Boolean).join(" · "),
        category: category(refund.categoryId),
        amount: signed(refund.amount, "income"),
        value: -refund.amount,
        isRefund: true,
        busy,
        actions: [
          {
            label: busy ? "Excluindo…" : "Excluir estorno",
            onClick: () => onDeleteRefund(refund.id),
            variant: "destructive" as const,
          },
        ],
      };
    }),
  ];

  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");
  const [sortKey, setSortKey] = useState<BillSortKey>("date");
  const [sortDir, setSortDir] = useState<BillSortDir>("desc");
  const visibleRows = filterAndSortBillRows(rows, { search, date, sortKey, sortDir });
  const filtering = search.trim() !== "" || date !== "";

  function sortBy(key: BillSortKey) {
    if (key === sortKey) setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  const hasUnpaid = entry.installments.some((i) => !i.isPaid);
  const hasPaid = entry.installments.some((i) => i.isPaid);

  function exportCsv() {
    downloadCsv(
      billCsvFileName(entry.card.name, year, month),
      buildBillCsv(entry, personMap, categoryMap),
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 lg:px-5">
        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto lg:flex-1">
          <label className="relative flex min-w-0 basis-full items-center lg:max-w-64 lg:flex-1 lg:basis-auto">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar descrição"
              aria-label="Buscar descrição"
              className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring lg:h-9 lg:rounded-lg"
            />
          </label>
          <DatePicker
            value={date}
            onChange={setDate}
            placeholder="Data"
            ariaLabel="Filtrar por data"
            className="h-11 w-36 rounded-xl border-border bg-card lg:h-9 lg:rounded-lg"
          />
          {filtering && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDate("");
              }}
              className="h-11 rounded-xl px-3 text-sm text-muted-foreground transition-colors hover:text-foreground lg:h-9"
            >
              Limpar
            </button>
          )}
          <MobileSort sortKey={sortKey} sortDir={sortDir} onSort={sortBy} />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted"
          >
            Exportar
          </button>
          {hasUnpaid && (
            <button
              type="button"
              onClick={onPay}
              disabled={paying}
              className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {paying ? "Pagando…" : "Marcar como paga"}
            </button>
          )}
          {hasPaid && (
            <DropdownMenu
              align="right"
              items={[
                {
                  label: unpaying ? "Desfazendo…" : "Desfazer pagamento",
                  onClick: onUnpay,
                  variant: "destructive",
                },
              ]}
              trigger={
                <button
                  type="button"
                  aria-label={`Mais ações de ${entry.card.name}`}
                  disabled={unpaying}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-border bg-card transition-colors hover:bg-muted disabled:opacity-60"
                >
                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                </button>
              }
            />
          )}
        </div>
      </div>
      <table
        aria-label={`Lançamentos de ${entry.card.name}`}
        className="w-full border-separate border-spacing-0 lg:table-fixed"
      >
        <thead className="hidden lg:table-header-group">
          <tr className="text-left text-xs font-medium text-muted-foreground">
            <SortHeader
              label="Data"
              column="date"
              className="w-[84px]"
              {...{ sortKey, sortDir, onSort: sortBy }}
            />
            <th scope="col" className={cn(CELL, "py-1.5 font-medium")}>
              Descrição
            </th>
            <th scope="col" className={cn(CELL, "w-[164px] py-1.5 font-medium")}>
              Categoria
            </th>
            <SortHeader
              label="Valor"
              column="amount"
              className="w-[134px] text-right"
              {...{ sortKey, sortDir, onSort: sortBy }}
            />
            <th scope="col" className={cn(CELL, "w-[54px] py-1.5")}>
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {visibleRows.map((row) => (
            <BillRow key={row.key} row={row} />
          ))}
          {visibleRows.length === 0 && (
            <tr>
              <td
                colSpan={5}
                className={cn(CELL, "py-6 text-center text-sm text-muted-foreground")}
              >
                Nenhum lançamento encontrado
              </td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="bg-background">
            <td className={cn(CELL, DESKTOP_ONLY, "py-3")} />
            <th scope="row" className={cn(CELL, "py-3 text-left text-sm font-semibold")}>
              Total da fatura
            </th>
            <td className={cn(CELL, DESKTOP_ONLY, "py-3")} />
            <td
              className={cn(
                CELL,
                "whitespace-nowrap py-3 text-right text-base font-bold tabular-nums",
              )}
            >
              {brl(entry.total)}
            </td>
            <td className={cn(CELL, "py-3")} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
