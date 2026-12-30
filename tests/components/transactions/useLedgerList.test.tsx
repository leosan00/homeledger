/**
 * @jest-environment jsdom
 */

import { act, renderHook } from "@testing-library/react";
import type { LedgerRow } from "@/components/transactions/ledgerRows";
import { useLedgerList } from "@/components/transactions/useLedgerList";

function row(id: string, dateIso: string, amount: number, type: LedgerRow["type"] = "EXPENSE") {
  return {
    kind: "transaction",
    key: `transaction:${id}`,
    type,
    origin: "single",
    dateIso,
    description: id,
    detail: null,
    categoryId: null,
    categoryParentId: null,
    categoryLabel: null,
    personId: "p1",
    payment: "PIX",
    amount,
    source: {} as never,
  } as LedgerRow;
}

const rows = Array.from({ length: 25 }, (_, i) =>
  row(`r${i}`, `2026-12-${String(i + 1).padStart(2, "0")}`, i + 1, i === 0 ? "INCOME" : "EXPENSE"),
);

describe("useLedgerList", () => {
  it("defaults to newest first, 20 per page", () => {
    const { result } = renderHook(() => useLedgerList(rows));
    expect(result.current.sortKey).toBe("date");
    expect(result.current.sortDir).toBe("desc");
    expect(result.current.pageRows).toHaveLength(20);
    expect(result.current.pageRows[0].key).toBe("transaction:r24");
    expect(result.current.totalPages).toBe(2);
    expect(result.current.filteredCount).toBe(25);
  });

  it("flips direction when picking the active key, starts desc on a new key", () => {
    const { result } = renderHook(() => useLedgerList(rows));
    act(() => result.current.pickSort("date"));
    expect(result.current.sortDir).toBe("asc");
    act(() => result.current.pickSort("amount"));
    expect(result.current.sortKey).toBe("amount");
    expect(result.current.sortDir).toBe("desc");
  });

  it("filters, counts active filters, resets the page and clears", () => {
    const { result } = renderHook(() => useLedgerList(rows));
    act(() => result.current.setPage(1));
    act(() => result.current.setFilter("types", ["INCOME"]));
    expect(result.current.page).toBe(0);
    expect(result.current.filteredCount).toBe(1);
    expect(result.current.activeFilterCount).toBe(1);
    act(() => result.current.clearFilters());
    expect(result.current.filteredCount).toBe(25);
    expect(result.current.activeFilterCount).toBe(0);
  });

  it("resets the page when the page size changes", () => {
    const { result } = renderHook(() => useLedgerList(rows));
    act(() => result.current.setPage(1));
    act(() => result.current.setPageSize(50));
    expect(result.current.page).toBe(0);
    expect(result.current.totalPages).toBe(1);
  });
});

describe("useLedgerList — active filters", () => {
  it("counts a filter once however many values it has, and ignores empty ones", () => {
    const { result } = renderHook(() => useLedgerList(rows));
    act(() => result.current.setFilter("types", ["INCOME", "EXPENSE"]));
    act(() => result.current.setFilter("payments", []));
    expect(result.current.activeFilterCount).toBe(1);
    act(() => result.current.setFilter("search", "r1"));
    expect(result.current.activeFilterCount).toBe(2);
  });

  it("falls back to the last page when the rows shrink under it", () => {
    const { result, rerender } = renderHook(({ list }) => useLedgerList(list), {
      initialProps: { list: rows },
    });
    act(() => result.current.setPage(1));
    expect(result.current.pageRows).toHaveLength(5);

    rerender({ list: rows.slice(0, 20) });
    expect(result.current.page).toBe(0);
    expect(result.current.totalPages).toBe(1);
    expect(result.current.pageRows).toHaveLength(20);

    rerender({ list: [] });
    expect(result.current.page).toBe(0);
    expect(result.current.pageRows).toHaveLength(0);
  });
});
