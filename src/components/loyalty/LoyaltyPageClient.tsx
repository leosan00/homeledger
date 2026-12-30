"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { LoyaltyActivityAside } from "./LoyaltyActivityAside";
import { LoyaltyCardAccrualTable } from "./LoyaltyCardAccrualTable";
import { LoyaltyProgramCreateDialog } from "./LoyaltyProgramCreateDialog";
import { AddProgramTile, LoyaltyProgramTile } from "./LoyaltyProgramTile";
import { LoyaltySimulateDialog } from "./LoyaltySimulateDialog";
import { LoyaltyTransferDialog } from "./LoyaltyTransferDialog";
import { LoyaltyTransferTable } from "./LoyaltyTransferTable";
import type { LoyaltyOverviewData } from "./loyaltyOverview.types";
import { formatPoints, monthLabel } from "./loyaltyScreen";

type Props = {
  overview: LoyaltyOverviewData;
  personId?: string;
};

const SECONDARY_BUTTON =
  "inline-flex h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50 lg:h-9 lg:rounded-lg lg:px-3.5";

export function LoyaltyPageClient({ overview, personId }: Props) {
  const router = useRouter();
  const [openProgram, setOpenProgram] = useState(false);
  const [openTransfer, setOpenTransfer] = useState(false);
  const [openSimulator, setOpenSimulator] = useState(false);
  const { programs } = overview;
  const balances = useMemo(
    () => Object.fromEntries(programs.map((p) => [p.id, p.balance])),
    [programs],
  );

  function done(close: (open: boolean) => void) {
    close(false);
    router.refresh();
  }

  const summary = [monthLabel(overview.year, overview.month)];
  if (overview.estimatedTotal > 0)
    summary.push(`${formatPoints(overview.estimatedTotal)} pontos estimados no mês`);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 basis-full flex-col gap-0.5 sm:basis-0 sm:flex-1">
          <h1 className="text-[22px] font-semibold tracking-tight lg:text-2xl">Milhas</h1>
          <p className="text-xs text-muted-foreground tabular-nums lg:text-[13px]">
            {summary.join(" · ")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpenSimulator(true)}
          disabled={programs.length === 0}
          className={SECONDARY_BUTTON}
        >
          Simular compra
        </button>
        <button
          type="button"
          onClick={() => setOpenTransfer(true)}
          disabled={programs.length < 2}
          className={SECONDARY_BUTTON}
        >
          Transferir pontos
        </button>
        <button
          type="button"
          onClick={() => setOpenProgram(true)}
          className="inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 lg:h-9 lg:rounded-lg lg:px-3.5"
        >
          + Novo programa
        </button>
      </header>

      <div className="flex flex-wrap gap-5">
        {programs.map((program) => (
          <LoyaltyProgramTile key={program.id} program={program} />
        ))}
        {programs.length === 0 && <AddProgramTile onClick={() => setOpenProgram(true)} />}
      </div>

      {programs.length > 0 && (
        <div className="flex flex-wrap items-start gap-5">
          {overview.cardAccrual.length > 0 ? (
            <LoyaltyCardAccrualTable
              rows={overview.cardAccrual}
              programs={programs}
              usdBrlRate={overview.usdBrlRate}
            />
          ) : (
            <p className="min-w-0 flex-[3_1_520px] rounded-xl border border-dashed border-border px-5 py-4 text-sm text-muted-foreground">
              Vincule um programa e a taxa de pontos a um cartão, em Cartões, para estimar o acúmulo
              do mês.
            </p>
          )}
          <LoyaltyActivityAside
            expiry={overview.expiry}
            recent={overview.recent}
            programs={programs}
            today={new Date()}
          />
        </div>
      )}

      {programs.length > 0 && (
        <LoyaltyTransferTable transfers={overview.transfers} programs={programs} />
      )}

      <LoyaltyProgramCreateDialog
        open={openProgram}
        onClose={() => setOpenProgram(false)}
        onSuccess={() => done(setOpenProgram)}
      />
      <LoyaltyTransferDialog
        open={openTransfer}
        onClose={() => setOpenTransfer(false)}
        onSuccess={() => done(setOpenTransfer)}
        programs={programs}
        personId={personId}
        balances={balances}
      />
      <LoyaltySimulateDialog
        open={openSimulator}
        programs={programs}
        onClose={() => setOpenSimulator(false)}
      />
    </div>
  );
}
