import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatBRL } from "./installmentNote";
import type { Totals } from "./summary";

type Props = {
  totals: Totals;
  progress: { current: number; total: number } | null;
  submitting: boolean;
  onSubmit: () => void;
};

function plural(count: number): string {
  return `${count} ${count === 1 ? "lançamento" : "lançamentos"}`;
}

/** Always in reach: what is waiting to be saved, and the single save button. */
export function BulkFooter({ totals, progress, submitting, onSubmit }: Props) {
  return (
    <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-border bg-card px-4 py-3 shadow-lg shadow-black/[0.06] sm:px-5 lg:bottom-4">
      <p className="min-w-0 flex-1 text-sm" aria-live="polite">
        {progress ? (
          <span className="text-muted-foreground">
            Salvando {progress.current} de {progress.total}…
          </span>
        ) : (
          <Summary totals={totals} />
        )}
      </p>
      <Link
        href="/transactions"
        className={buttonVariants({ variant: "outline", className: "hidden sm:inline-flex" })}
      >
        Cancelar
      </Link>
      <Button
        type="button"
        onClick={onSubmit}
        disabled={submitting || totals.count === 0}
        className="w-full sm:w-auto"
      >
        {submitting ? "Salvando…" : `Salvar ${plural(totals.count)}`}
      </Button>
    </div>
  );
}

function Summary({ totals }: { totals: Totals }) {
  if (totals.count === 0) {
    return <span className="text-muted-foreground">Nada para salvar ainda.</span>;
  }
  return (
    <span className="tabular-nums">
      <strong className="font-semibold">{plural(totals.count)}</strong>
      {totals.expenseCents > 0 && (
        <>
          <span className="text-muted-foreground"> · despesas </span>
          <strong className="amount-negative font-semibold tracking-tight">
            −{formatBRL(totals.expenseCents)}
          </strong>
        </>
      )}
      {totals.incomeCents > 0 && (
        <>
          <span className="text-muted-foreground"> · receitas </span>
          <strong className="amount-positive font-semibold tracking-tight">
            +{formatBRL(totals.incomeCents)}
          </strong>
        </>
      )}
    </span>
  );
}
