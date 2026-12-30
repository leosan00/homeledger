"use client";

import { Plus } from "lucide-react";
import { MonthNav } from "@/components/monthly-view/MonthNav";

type Props = { year: number; month: number; subtitle: string; onCreate: () => void };

/**
 * Title, month switcher and "Nova categoria". Desktop: one line. Phones: a "+" button by the title
 * and the month switcher on a line of its own.
 */
export function CategoriesHeader({ year, month, subtitle, onCreate }: Props) {
  return (
    <>
      <header className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="text-[22px] font-semibold tracking-tight lg:text-2xl">Categorias</h1>
          <p className="text-xs text-muted-foreground tabular-nums lg:text-[13px]">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onCreate}
          aria-label="Nova categoria"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition-colors active:bg-primary/90 lg:hidden"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="hidden items-center gap-3 lg:flex">
          <MonthNav year={year} month={month} basePath="/categories" />
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            + Nova categoria
          </button>
        </div>
      </header>

      <div className="lg:hidden">
        <MonthNav
          year={year}
          month={month}
          basePath="/categories"
          labelClassName="flex-1 select-none text-center text-[17px] font-semibold leading-tight"
        />
      </div>
    </>
  );
}
