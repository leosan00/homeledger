import type { LoyaltyOverviewData, OverviewProgram, OverviewRecent } from "./loyaltyOverview.types";
import {
  daysUntil,
  formatPoints,
  formatSignedPoints,
  longDateLabel,
  shortMonthLabel,
} from "./loyaltyScreen";

type Props = {
  expiry: LoyaltyOverviewData["expiry"];
  recent: OverviewRecent[];
  programs: OverviewProgram[];
  today: Date;
};

/** Side column of the Milhas screen: the next expiry warning and the latest redemptions. */
export function LoyaltyActivityAside({ expiry, recent, programs, today }: Props) {
  const nameOf = (id: string) => programs.find((p) => p.id === id)?.name ?? "Programa";
  const days = expiry ? daysUntil(expiry.date, today) : 0;

  return (
    <aside className="flex max-w-full flex-[1_1_280px] flex-col gap-4 lg:max-w-[360px]">
      {expiry && (
        <section
          aria-label="Pontos a vencer"
          className="flex flex-col gap-1.5 rounded-xl bg-warning-bg px-5 py-4 text-warning"
        >
          <span className="text-sm font-semibold tabular-nums">
            {formatPoints(expiry.points)} pontos {nameOf(expiry.programId)} vencem em{" "}
            {longDateLabel(expiry.date)}
          </span>
          <span className="text-[13px] tabular-nums">
            {days <= 0 ? "Vencem hoje." : `Faltam ${days} ${days === 1 ? "dia" : "dias"}.`}
          </span>
        </section>
      )}
      <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5">
        <h2 className="m-0 text-base font-semibold tracking-tight">Últimos resgates</h2>
        <p className="-mt-2 m-0 text-xs text-muted-foreground">
          Resgates são registrados na página de cada programa.
        </p>
        {recent.length === 0 && (
          <p className="m-0 text-sm text-muted-foreground">Nenhum resgate registrado ainda.</p>
        )}
        {recent.map((item, index) => (
          <div
            key={`${item.kind}-${item.id}`}
            className={`flex justify-between gap-3 text-sm ${
              index > 0 ? "border-t border-border pt-3" : ""
            }`}
          >
            <span className="min-w-0">
              <span className="block truncate font-medium">{titleOf(item)}</span>
              <span className="block text-xs text-muted-foreground">
                {item.kind === "REDEEM"
                  ? nameOf(item.programId)
                  : `${nameOf(item.fromProgramId)} → ${nameOf(item.toProgramId)}`}{" "}
                · {shortMonthLabel(item.date)}
              </span>
            </span>
            <span className="whitespace-nowrap font-semibold tabular-nums">
              {formatSignedPoints(item.points)}
            </span>
          </div>
        ))}
      </section>
    </aside>
  );
}

function titleOf(item: OverviewRecent): string {
  if (item.description) return item.description;
  return item.kind === "REDEEM" ? "Resgate" : "Transferência";
}
