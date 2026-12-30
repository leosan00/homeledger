"use client";

import { MoreHorizontal, Plus } from "lucide-react";
import { Fragment, useId } from "react";
import { useMoney } from "@/components/dashboard/useMoney";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { closingLabel, dueLabel, loyaltyLabel } from "./cardTiles";
import type { CreditCardItem } from "./creditCard.types";

type Props = {
  card: CreditCardItem;
  programName: string | null;
  bill: { total: number; remaining: number } | undefined;
  onEdit: () => void;
  onDelete: () => void;
};

/** One card on the Cartões grid: a colored face with its name, its days and the current bill. */
export function CreditCardTile({ card, programName, bill, onEdit, onDelete }: Props) {
  const titleId = useId();
  const rows = [
    { term: "Fecha", value: closingLabel(card), numeric: true },
    { term: "Vence", value: dueLabel(card), numeric: true },
    {
      term: "Milhas",
      value: programName ? loyaltyLabel(programName, card.pointsPerDollar) : null,
      numeric: false,
    },
  ].filter((row) => row.value !== null);
  return (
    <article
      aria-labelledby={titleId}
      className="flex min-w-0 flex-[1_1_300px] flex-col overflow-hidden rounded-xl border border-border bg-card"
    >
      <div
        className="flex min-h-[88px] flex-col px-5 pb-4 pt-3.5 text-white"
        style={{ backgroundColor: card.color }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="m-0 truncate text-[15px] font-semibold">
            {card.name}
          </h2>
          <DropdownMenu
            align="right"
            items={[
              { label: "Editar", onClick: onEdit },
              { label: "Excluir", onClick: onDelete, variant: "destructive" },
            ]}
            trigger={
              <button
                type="button"
                aria-label={`Ações de ${card.name}`}
                className="-mr-2 grid h-9 w-9 place-items-center rounded-lg text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>
            }
          />
        </div>
      </div>
      {rows.length > 0 && (
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 px-5 py-4 text-sm">
          {rows.map((row) => (
            <Fragment key={row.term}>
              <dt className="text-muted-foreground">{row.term}</dt>
              <dd className={cn("m-0 text-right font-medium", row.numeric && "tabular-nums")}>
                {row.value}
              </dd>
            </Fragment>
          ))}
        </dl>
      )}
      <CurrentBill bill={bill} />
    </article>
  );
}

function CurrentBill({ bill }: { bill: Props["bill"] }) {
  const { brl } = useMoney();
  const paid = bill !== undefined && bill.total > 0 && bill.remaining === 0;
  return (
    <div className="mt-auto flex items-center justify-between gap-3 border-t border-border px-5 py-3 text-[13px]">
      <span className="text-muted-foreground">Fatura atual</span>
      <span className="flex items-center gap-2">
        {paid && (
          <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">
            Paga ✓
          </span>
        )}
        <span className="font-semibold tabular-nums tracking-tight">{brl(bill?.total ?? 0)}</span>
      </span>
    </div>
  );
}

/** Dashed tile at the end of the grid that opens the new card form. */
export function AddCardTile({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[72px] flex-[1_1_300px] flex-col items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Plus className="h-6 w-6" aria-hidden="true" />
      Adicionar cartão
    </button>
  );
}
