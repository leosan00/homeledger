"use client";

import { Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TablePagination } from "@/components/ui/table-pagination";
import type { LedgerSortDir, LedgerSortKey } from "../ledgerRows";
import { LedgerListMobile } from "./LedgerListMobile";
import { LedgerTableDesktop } from "./LedgerTableDesktop";
import type { LedgerListViewProps } from "./types";

const SORT_LABEL: Record<`${LedgerSortKey}-${LedgerSortDir}`, string> = {
  "date-desc": "Ordenado por data · mais recentes primeiro",
  "date-asc": "Ordenado por data · mais antigas primeiro",
  "amount-desc": "Ordenado por valor · maior valor primeiro",
  "amount-asc": "Ordenado por valor · menor valor primeiro",
};

export function countLabel(filtered: number, total: number): string {
  const noun = total === 1 ? "lançamento" : "lançamentos";
  return filtered === total ? `${total} ${noun}` : `${filtered} de ${total} ${noun}`;
}

type Props = LedgerListViewProps & {
  totalCount: number;
  filteredCount: number;
  onClearFilters: () => void;
  page: number;
  totalPages: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (size: number) => void;
};

function EmptyState({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card px-4 py-12 text-center text-muted-foreground">
      <Receipt className="h-8 w-8 opacity-30" aria-hidden="true" />
      <p className="text-sm">
        {filtered ? "Nenhum lançamento com esses filtros." : "Nenhuma transação neste mês."}
      </p>
      {filtered && (
        <Button variant="outline" size="sm" onClick={onClear}>
          Limpar filtros
        </Button>
      )}
    </div>
  );
}

/** The Transações list: one card on desktop, a sort strip plus a card of rows on phones. */
export function LedgerList(props: Props) {
  const { totalCount, filteredCount, onClearFilters, sortKey, sortDir } = props;
  if (filteredCount === 0) {
    return <EmptyState filtered={totalCount > 0} onClear={onClearFilters} />;
  }
  const heading = (
    <div className="flex items-baseline justify-between gap-3 text-[13px]">
      <h2 className="font-semibold">{SORT_LABEL[`${sortKey}-${sortDir}`]}</h2>
      <span className="text-muted-foreground tabular-nums">
        {countLabel(filteredCount, totalCount)}
      </span>
    </div>
  );
  return (
    <div className="flex flex-col gap-3">
      <section className="hidden rounded-xl border border-border bg-card lg:block">
        <div className="px-3.5 pb-1 pt-3.5">{heading}</div>
        <LedgerTableDesktop {...props} />
      </section>
      <section className="flex flex-col gap-1.5 lg:hidden">
        <LedgerListMobile {...props} />
      </section>
      <TablePagination {...props} />
    </div>
  );
}
