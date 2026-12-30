"use client";

import { Button } from "@/components/ui/button";
import { PageSizeSelector } from "@/components/ui/page-size-selector";

type Props = {
  page: number;
  totalPages: number;
  setPage: (page: number) => void;
  pageSize: number;
  setPageSize: (size: number) => void;
};

/** Page size on the left; previous / "2 / 5" / next on the right when there is more than one page. */
export function TablePagination({ page, totalPages, setPage, pageSize, setPageSize }: Props) {
  return (
    <div className="flex items-center justify-between gap-3">
      <PageSizeSelector value={pageSize} onChange={setPageSize} />
      {totalPages > 1 && (
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            ← Anterior
          </Button>
          <span className="text-sm text-muted-foreground tabular-nums">
            {page + 1} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Próximo →
          </Button>
        </div>
      )}
    </div>
  );
}
