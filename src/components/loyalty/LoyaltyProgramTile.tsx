import Link from "next/link";
import type { OverviewProgram } from "./loyaltyOverview.types";
import { formatPoints, formatSignedPoints, pointsUnit } from "./loyaltyScreen";

/** One program on the Milhas screen: its balance and what the cards should earn this month. */
export function LoyaltyProgramTile({ program }: { program: OverviewProgram }) {
  return (
    <Link
      href={`/loyalty/${program.id}`}
      className="flex min-w-0 flex-[1_1_260px] flex-col gap-2 rounded-xl border border-border border-t-4 bg-card px-5 pb-4 pt-3.5 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{ borderTopColor: program.color }}
    >
      <span
        className="flex items-center gap-2 text-sm font-semibold"
        style={{ color: program.color }}
      >
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: program.color }}
        />
        <span className="truncate">{program.name}</span>
      </span>
      <span className="flex items-baseline gap-2">
        <span className="text-[28px] font-semibold leading-tight tracking-tight tabular-nums">
          {formatPoints(program.balance)}
        </span>
        <span className="text-[13px] text-muted-foreground">{pointsUnit(program.type)}</span>
      </span>
      <span
        className={`text-[13px] font-medium tabular-nums ${
          program.estimatedThisMonth > 0 ? "text-income" : "text-muted-foreground"
        }`}
      >
        {program.estimatedThisMonth > 0
          ? `${formatSignedPoints(program.estimatedThisMonth)} este mês`
          : "Nada estimado este mês"}
      </span>
    </Link>
  );
}

/** Dashed tile at the end of the row that opens the new program form. */
export function AddProgramTile({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[72px] flex-[1_1_260px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      + Adicionar programa
    </button>
  );
}
