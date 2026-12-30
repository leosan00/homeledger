"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

type Props = {
  year: number;
  month: number;
  basePath?: string;
  paramPrefix?: string;
  /** Overrides the month label's style (the dashboard shows it as a heading-sized label). */
  labelClassName?: string;
  /** Another year param kept equal to this nav's year (the dashboard's `annualYear`). */
  linkedYearParam?: string;
  /** Small line under the month name (the Transações page shows the entry count on phones). */
  subtitle?: string;
};

export function MonthNav({
  year,
  month,
  basePath = "/dashboard",
  paramPrefix = "",
  labelClassName = "font-semibold text-sm w-36 text-center select-none",
  linkedYearParam,
  subtitle,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const yearKey = paramPrefix ? `${paramPrefix}Year` : "year";
  const monthKey = paramPrefix ? `${paramPrefix}Month` : "month";

  function navigate(newYear: number, newMonth: number) {
    const params = new URLSearchParams(window.location.search);
    params.set(yearKey, String(newYear));
    params.set(monthKey, String(newMonth));
    if (linkedYearParam) params.set(linkedYearParam, String(newYear));
    startTransition(() => {
      router.push(`${basePath}?${params.toString()}`, { scroll: false });
    });
  }

  function prev() {
    if (month === 1) navigate(year - 1, 12);
    else navigate(year, month - 1);
  }

  function next() {
    if (month === 12) navigate(year + 1, 1);
    else navigate(year, month + 1);
  }

  return (
    <div
      className={`flex items-center gap-1 transition-opacity duration-200 ${isPending ? "opacity-50" : ""}`}
      aria-busy={isPending}
    >
      <button
        type="button"
        onClick={prev}
        disabled={isPending}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none sm:h-8 sm:w-8 sm:rounded-lg"
        aria-label="Mês anterior"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className={labelClassName}>
        {MONTH_NAMES[month - 1]} {year}
        {subtitle && (
          <span className="block text-xs font-normal text-muted-foreground tabular-nums">
            {subtitle}
          </span>
        )}
      </span>
      <button
        type="button"
        onClick={next}
        disabled={isPending}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none sm:h-8 sm:w-8 sm:rounded-lg"
        aria-label="Próximo mês"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
