"use client";

import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Category, Person } from "../types";
import { BULK_ROW_COLUMNS, BULK_ROW_GRID, BulkAddRow, descriptionInputId } from "./BulkAddRow";
import { ColumnHeaders } from "./RowField";
import type { BulkRows } from "./useBulkRows";

type Props = {
  bulk: BulkRows;
  people: Person[];
  categories: Category[];
  cards: { id: string; name: string; closureDay: number | null }[];
  disabled: boolean;
};

/** One row per entry, whatever it is: expense, income or a card purchase. */
export function BulkTable({ bulk, people, categories, cards, disabled }: Props) {
  const [focusId, setFocusId] = useState<string | null>(null);

  // A row added from the keyboard (or copied) takes focus once it is on screen.
  useEffect(() => {
    if (!focusId) return;
    document.getElementById(descriptionInputId(focusId))?.focus();
    setFocusId(null);
  }, [focusId]);

  function goToNextRow(index: number) {
    const next = bulk.rows[index + 1];
    setFocusId(next ? next.clientId : bulk.addRow());
  }

  return (
    <section
      aria-label="Lançamentos"
      className="overflow-x-auto rounded-xl border border-border bg-card shadow-sm shadow-black/[0.04] dark:shadow-none"
    >
      <div className="lg:min-w-[59rem]">
        <ColumnHeaders
          template={BULK_ROW_GRID}
          labels={BULK_ROW_COLUMNS}
          rightAligned={["Valor (R$)"]}
        />
        <div className="divide-y divide-border">
          {bulk.rows.map((row, index) => (
            <BulkAddRow
              key={row.clientId}
              row={row}
              index={index}
              people={people}
              categories={categories}
              cards={cards}
              disabled={disabled}
              onChange={(patch) => bulk.editRow(row.clientId, patch)}
              onRemove={() => bulk.removeRow(row.clientId)}
              onDuplicate={() => setFocusId(bulk.duplicateRow(row.clientId))}
              onEnter={() => goToNextRow(index)}
            />
          ))}
        </div>
      </div>
      <div className="border-t border-border px-3 py-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => setFocusId(bulk.addRow())}
          disabled={disabled}
          className="gap-1.5 border-dashed bg-transparent"
        >
          <Plus className="h-4 w-4" />
          Adicionar linha
        </Button>
      </div>
    </section>
  );
}
