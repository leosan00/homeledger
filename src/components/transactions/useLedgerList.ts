"use client";

import { useMemo, useState } from "react";
import {
  EMPTY_LEDGER_FILTERS,
  filterLedgerRows,
  type LedgerFilters,
  type LedgerRow,
  type LedgerSortDir,
  type LedgerSortKey,
  sortLedgerRows,
} from "./ledgerRows";

/** Filter, sort and page state for the Transações list. Any change goes back to page one. */
export function useLedgerList(rows: LedgerRow[], initialPageSize = 20) {
  const [filters, setFilters] = useState<LedgerFilters>(EMPTY_LEDGER_FILTERS);
  const [sortKey, setSortKey] = useState<LedgerSortKey>("date");
  const [sortDir, setSortDir] = useState<LedgerSortDir>("desc");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const visible = useMemo(
    () => sortLedgerRows(filterLedgerRows(rows, filters), sortKey, sortDir),
    [rows, filters, sortKey, sortDir],
  );

  function setFilter<K extends keyof LedgerFilters>(key: K, value: LedgerFilters[K]) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(0);
  }

  function clearFilters() {
    setFilters(EMPTY_LEDGER_FILTERS);
    setPage(0);
  }

  function pickSort(key: LedgerSortKey) {
    if (key === sortKey) setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
    setPage(0);
  }

  function setPageSize(size: number) {
    setPageSizeState(size);
    setPage(0);
  }

  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  // Rows can shrink under the current page (a delete, another month): show the last page then.
  const currentPage = Math.min(page, totalPages - 1);
  const activeFilterCount = Object.values(filters).filter((v) => v.length > 0).length;

  return {
    filters,
    setFilter,
    clearFilters,
    activeFilterCount,
    sortKey,
    sortDir,
    pickSort,
    page: currentPage,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    filteredCount: visible.length,
    pageRows: visible.slice(currentPage * pageSize, (currentPage + 1) * pageSize),
  };
}
