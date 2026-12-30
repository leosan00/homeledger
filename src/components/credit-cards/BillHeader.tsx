"use client";

import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { useMoney } from "@/components/dashboard/useMoney";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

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

const outlineButton =
  "inline-flex h-9 items-center rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:bg-muted";

function cardsLabel(count: number): string {
  return `${count} ${count === 1 ? "cartão" : "cartões"}`;
}

/** "‹ dez 2026 ›" on desktop; a wide switcher on phones. */
function BillMonthSwitcher({
  year,
  month,
  onPrev,
  onNext,
  className,
}: {
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
  className?: string;
}) {
  const arrow =
    "grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-card transition-colors hover:bg-muted lg:h-7 lg:w-7 lg:rounded-md lg:border-0 lg:bg-transparent";
  return (
    <div
      className={cn(
        "flex items-center gap-1 lg:h-9 lg:rounded-lg lg:border lg:border-border lg:bg-card lg:px-1",
        className,
      )}
    >
      <button type="button" onClick={onPrev} aria-label="Mês anterior" className={arrow}>
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="flex-1 select-none text-center text-[17px] font-semibold lg:px-1.5 lg:text-sm lg:font-medium">
        <span className="lg:hidden">
          {MONTH_NAMES[month - 1]} {year}
        </span>
        <span className="hidden lg:inline">
          {MONTH_NAMES[month - 1].slice(0, 3).toLowerCase()} {year}
        </span>
      </span>
      <button type="button" onClick={onNext} aria-label="Próximo mês" className={arrow}>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Title with what the month's bills add up to, the month switcher and the entry actions. */
export function BillHeader({
  year,
  month,
  cardCount,
  openTotal,
  allExpanded,
  onToggleAll,
  onPrev,
  onNext,
  onNewPurchase,
  onNewRefund,
}: {
  year: number;
  month: number;
  cardCount: number;
  openTotal: number;
  allExpanded: boolean;
  onToggleAll: () => void;
  onPrev: () => void;
  onNext: () => void;
  onNewPurchase: () => void;
  onNewRefund: () => void;
}) {
  const { brl } = useMoney();
  const summary = [`${MONTH_NAMES[month - 1]} ${year}`, cardsLabel(cardCount)];
  if (openTotal > 0) summary.push(`${brl(openTotal)} em aberto`);
  return (
    <header className="flex flex-wrap items-center gap-2.5 lg:gap-x-4 lg:gap-y-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 className="text-[22px] font-semibold tracking-tight lg:text-2xl">Faturas</h1>
        <p className="text-xs text-muted-foreground tabular-nums lg:text-[13px]">
          {summary.join(" · ")}
        </p>
      </div>
      {cardCount > 1 && (
        <button
          type="button"
          onClick={onToggleAll}
          className={cn(outlineButton, "hidden lg:inline-flex")}
        >
          {allExpanded ? "Recolher todas" : "Expandir todas"}
        </button>
      )}
      <BillMonthSwitcher
        year={year}
        month={month}
        onPrev={onPrev}
        onNext={onNext}
        className="order-last basis-full lg:order-none lg:basis-auto"
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onNewPurchase}
          className="inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 lg:h-9 lg:rounded-lg lg:px-3.5"
        >
          + Nova compra
        </button>
        <DropdownMenu
          align="right"
          items={[{ label: "Novo estorno", onClick: onNewRefund }]}
          trigger={
            <button
              type="button"
              aria-label="Mais ações"
              className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-card transition-colors hover:bg-muted lg:h-9 lg:w-9 lg:rounded-lg"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          }
        />
      </div>
    </header>
  );
}
