import { useState } from "react";

export type Page<T> = { page: number; totalPages: number; rows: T[] };

/** One page of rows; a page out of range is clamped, and an empty list has one empty page. */
export function paginate<T>(rows: T[], page: number, pageSize: number): Page<T> {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(page, 0), totalPages - 1);
  return {
    page: current,
    totalPages,
    rows: rows.slice(current * pageSize, (current + 1) * pageSize),
  };
}

/** Client-side paging over a list, with a page size the user can change. */
export function usePagination<T>(rows: T[], initialPageSize = 10) {
  const [requestedPage, setPage] = useState(0);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const { page, totalPages, rows: pageRows } = paginate(rows, requestedPage, pageSize);

  function setPageSize(size: number) {
    setPageSizeState(size);
    setPage(0);
  }

  return { page, totalPages, rows: pageRows, setPage, pageSize, setPageSize };
}
