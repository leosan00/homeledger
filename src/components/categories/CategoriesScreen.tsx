"use client";

import { Tags } from "lucide-react";
import { useMemo, useState } from "react";
import { RetryButton } from "@/components/dashboard/RetryButton";
import { useMoney } from "@/components/dashboard/useMoney";
import { Sheet } from "@/components/ui/sheet";
import { buildCategoryGroups } from "@/domain/services/CategoryBudgets";
import { CategoriesHeader } from "./CategoriesHeader";
import { CategoryBudgetListMobile } from "./CategoryBudgetListMobile";
import { CategoryBudgetTable } from "./CategoryBudgetTable";
import { CategoryEditForm } from "./CategoryEditForm";
import { CategoryForm } from "./CategoryForm";
import type { CategoryItem } from "./category.types";

type MonthEntries = {
  transactions: { type: string; amount: number; categoryId?: string | null }[];
  installments: { amount: number; categoryId?: string | null }[];
};

type Props = {
  categories: CategoryItem[];
  year: number;
  month: number;
  /** The month's entries, or null when they failed to load. */
  entries: MonthEntries | null;
};

const monthShort = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

/**
 * The Categorias screen: groups with the month's spending against their optional budget; editing
 * and adding a category open in a side sheet.
 */
export function CategoriesScreen({ categories, year, month, entries }: Props) {
  const { brl } = useMoney();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [creating, setCreating] = useState<{ parentId?: string } | null>(null);

  const { groups, budget } = useMemo(
    () =>
      buildCategoryGroups({
        categories,
        transactions: entries?.transactions ?? [],
        installments: entries?.installments ?? [],
      }),
    [categories, entries],
  );
  const selected = categories.find((c) => c.id === selectedId) ?? null;
  const monthLabel = monthShort.format(new Date(Date.UTC(year, month - 1, 1))).replace(".", "");

  function select(id: string) {
    setSelectedId(id);
    const category = categories.find((c) => c.id === id);
    if (category?.parentId) setExpanded((prev) => new Set(prev).add(category.parentId as string));
  }

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const subtitle = budget
    ? `Orçamento do mês: ${brl(budget.spent)} de ${brl(budget.total)} (${budget.pct}%)`
    : `${groups.length} ${groups.length === 1 ? "grupo" : "grupos"} · ${
        categories.length - groups.length
      } subcategorias`;

  return (
    <div className="flex flex-col gap-3.5 lg:gap-5">
      <CategoriesHeader
        year={year}
        month={month}
        subtitle={subtitle}
        onCreate={() => setCreating({})}
      />

      {entries === null && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-4"
        >
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar os gastos do mês.
          </p>
          <RetryButton />
        </div>
      )}

      {groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
          <Tags className="h-8 w-8 opacity-30" aria-hidden="true" />
          <p className="text-sm">Nenhuma categoria cadastrada</p>
        </div>
      ) : (
        <>
          <CategoryBudgetListMobile
            groups={groups}
            expanded={expanded}
            onSelect={select}
            onToggle={toggle}
          />
          <CategoryBudgetTable
            groups={groups}
            monthLabel={monthLabel}
            selectedId={selectedId}
            expanded={expanded}
            onSelect={select}
            onToggle={toggle}
          />
        </>
      )}

      <Sheet
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        title={selected ? `Editar · ${selected.name}` : "Editar categoria"}
      >
        {selected && (
          <CategoryEditForm
            key={selected.id}
            category={selected}
            categories={categories}
            onClose={() => setSelectedId(null)}
            onAddChild={(parentId) => {
              setSelectedId(null);
              setCreating({ parentId });
            }}
            onSelect={select}
          />
        )}
      </Sheet>

      <Sheet
        open={creating !== null}
        onClose={() => setCreating(null)}
        title={creating?.parentId ? "Nova subcategoria" : "Nova categoria"}
      >
        <CategoryForm
          key={creating?.parentId ?? "root"}
          categories={categories}
          defaultParentId={creating?.parentId}
          onSuccess={() => setCreating(null)}
          onCancel={() => setCreating(null)}
        />
      </Sheet>
    </div>
  );
}
