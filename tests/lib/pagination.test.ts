/**
 * @jest-environment jsdom
 */

import { act, renderHook } from "@testing-library/react";
import { paginate, usePagination } from "@/lib/pagination";

const rows = Array.from({ length: 25 }, (_, i) => i + 1);

describe("paginate", () => {
  it("slices one page and counts the pages", () => {
    expect(paginate(rows, 0, 10)).toEqual({
      page: 0,
      totalPages: 3,
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    });
    expect(paginate(rows, 2, 10).rows).toEqual([21, 22, 23, 24, 25]);
  });

  it("clamps a page past the end to the last page", () => {
    expect(paginate(rows, 9, 10).page).toBe(2);
    expect(paginate(rows, -1, 10).page).toBe(0);
  });

  it("has one empty page when there are no rows", () => {
    expect(paginate([], 0, 10)).toEqual({ page: 0, totalPages: 1, rows: [] });
  });
});

describe("usePagination", () => {
  it("moves between pages and goes back to the first one when the page size changes", () => {
    const { result } = renderHook(() => usePagination(rows, 10));
    expect(result.current.rows).toHaveLength(10);

    act(() => result.current.setPage(2));
    expect(result.current.rows).toEqual([21, 22, 23, 24, 25]);

    act(() => result.current.setPageSize(20));
    expect(result.current.page).toBe(0);
    expect(result.current.totalPages).toBe(2);
  });

  it("stays on a valid page when the rows shrink", () => {
    const { result, rerender } = renderHook(({ list }) => usePagination(list, 10), {
      initialProps: { list: rows },
    });
    act(() => result.current.setPage(2));
    rerender({ list: rows.slice(0, 12) });
    expect(result.current.page).toBe(1);
    expect(result.current.rows).toEqual([11, 12]);
  });
});
