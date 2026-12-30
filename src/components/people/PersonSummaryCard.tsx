"use client";

import { MoreHorizontal } from "lucide-react";
import { useId } from "react";
import { useMoney } from "@/components/dashboard/useMoney";
import { type DropdownItem, DropdownMenu } from "@/components/ui/dropdown-menu";
import type { SpendingSummary } from "./personSummaries";

type Props = {
  name: string;
  subtitle: string;
  /** What "Gasto em …" names: the month ("dezembro") or the year ("2026"). */
  periodLabel: string;
  /** Null when the period's spending could not be loaded. */
  summary: SpendingSummary | null;
  /** The share bar is left out of the household card, which is always the whole. */
  showShare: boolean;
  /** Card menu entries; none for the household card. */
  actions?: DropdownItem[];
};

const pct = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Two-letter avatar: the first letters of the first two words, or of a single name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}

/** One card on the Pessoas grid: who it is, what they spent in the period and how. */
export function PersonSummaryCard({
  name,
  subtitle,
  periodLabel,
  summary,
  showShare,
  actions,
}: Props) {
  const titleId = useId();
  return (
    <article
      aria-labelledby={titleId}
      className="flex min-w-0 flex-[1_1_280px] flex-col gap-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-foreground"
        >
          {initials(name)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <h2 id={titleId} title={name} className="m-0 truncate text-base font-semibold">
            {name}
          </h2>
          <span title={subtitle} className="truncate text-[13px] text-muted-foreground">
            {subtitle}
          </span>
        </span>
        {actions && actions.length > 0 && (
          <DropdownMenu
            align="right"
            items={actions}
            trigger={
              <button
                type="button"
                aria-label={`Ações de ${name}`}
                className="-mr-2 grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>
            }
          />
        )}
      </div>

      {summary ? (
        <Spending name={name} periodLabel={periodLabel} summary={summary} showShare={showShare} />
      ) : (
        <p className="m-0 text-[13px] text-muted-foreground">Gastos indisponíveis</p>
      )}
    </article>
  );
}

/** One line of the card's details; long values are cut and keep the whole text as a tooltip. */
function Detail({ term, value }: { term: string; value: string | null }) {
  return (
    <>
      <dt className="text-muted-foreground">{term}</dt>
      <dd title={value ?? undefined} className="m-0 truncate text-right font-medium">
        {value ?? "—"}
      </dd>
    </>
  );
}

/** The period's figures: amount spent, share of the household and the details. */
function Spending({
  name,
  periodLabel,
  summary,
  showShare,
}: {
  name: string;
  periodLabel: string;
  summary: SpendingSummary;
  showShare: boolean;
}) {
  const { brl } = useMoney();
  const share = Math.min(100, Math.max(0, summary.sharePct));
  return (
    <>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] text-muted-foreground">Gasto em {periodLabel}</span>
        <span className="text-2xl font-semibold tabular-nums tracking-tight">
          {brl(summary.spent)}
        </span>
      </div>

      {showShare && (
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[13px]">
            <span className="text-muted-foreground">Parte do total</span>
            <span className="font-semibold tabular-nums">{pct.format(share)}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={`Parte de ${name} no total`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(share)}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full bg-primary" style={{ width: `${share}%` }} />
          </div>
        </div>
      )}

      <dl className="m-0 mt-auto grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-border pt-3.5 text-sm">
        <Detail term="Maior categoria" value={summary.topCategory} />
        <Detail
          term="Pagamentos"
          value={summary.payments.length > 0 ? summary.payments.join(" · ") : null}
        />
      </dl>
    </>
  );
}
