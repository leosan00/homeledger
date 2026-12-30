"use client";

import { ChevronRight, CreditCard } from "lucide-react";
import { useMoney } from "@/components/dashboard/useMoney";
import { CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type { BillEntry } from "./BillView.types";
import { type BillStatus, billDatesLine, billStatus } from "./billCardStatus";

const STATUS: Record<BillStatus, { label: string; className: string }> = {
  open: { label: "Aberta", className: "bg-warning-bg text-warning" },
  paid: { label: "Paga ✓", className: "bg-accent text-accent-foreground" },
};

/** Whole-row toggle of one card's bill: name, closing and due dates, status and total. */
export function CardHeaderRow({ entry, isOpen }: { entry: BillEntry; isOpen: boolean }) {
  const { brl } = useMoney();
  const status = STATUS[billStatus(entry.installments)];
  const dates = billDatesLine(entry.card);
  return (
    <CollapsibleTrigger className="no-active-scale flex min-h-[68px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-background lg:gap-3.5 lg:px-5">
      <ChevronRight
        aria-hidden="true"
        className={cn(
          "h-[18px] w-[18px] shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
          isOpen && "rotate-90",
        )}
      />
      <span
        aria-hidden="true"
        className="hidden h-6 w-9 shrink-0 place-items-center rounded-[5px] bg-surface-2 text-muted-foreground sm:grid"
      >
        <CreditCard className="h-3.5 w-3.5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[15px] font-semibold">{entry.card.name}</span>
        {dates && (
          <span className="truncate text-[13px] text-muted-foreground tabular-nums">{dates}</span>
        )}
      </span>
      <span
        className={cn(
          "shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-xs",
          status.className,
        )}
      >
        {status.label}
      </span>
      <span className="shrink-0 text-right text-base font-semibold tabular-nums tracking-tight sm:w-[120px] lg:text-[17px]">
        {brl(entry.total)}
      </span>
    </CollapsibleTrigger>
  );
}
