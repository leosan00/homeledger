"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { LoyaltyProgramEditDialog } from "./LoyaltyProgramEditDialog";
import type { EditableProgram } from "./LoyaltyProgramForm";
import { LoyaltyPurchaseSimulator, type SimulatorSummary } from "./LoyaltyPurchaseSimulator";
import { formatReferenceRange } from "./loyaltyFormat";
import { formatPoints, pointsUnit } from "./loyaltyScreen";

type Props = {
  program: EditableProgram;
  balance: number;
  summary: SimulatorSummary;
  onNewTransaction: () => void;
};

const SECONDARY_BUTTON =
  "inline-flex h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted lg:h-9 lg:rounded-lg lg:px-3.5";

/** Program page header: name, balance and reference price, and the page's actions. */
export function LoyaltyProgramHeader({ program, balance, summary, onNewTransaction }: Props) {
  const router = useRouter();
  const [simulating, setSimulating] = useState(false);
  const [editing, setEditing] = useState(false);
  const range = formatReferenceRange(program.referenceMinPer1kBrl, program.referenceMaxPer1kBrl);
  const subtitle = [
    `${formatPoints(balance)} ${pointsUnit(program.type)}`,
    range ? `referência ${range}` : "referência do milheiro não definida",
  ].join(" · ");

  return (
    <header className="flex flex-wrap items-center gap-3">
      <div className="flex min-w-0 basis-full flex-col gap-0.5 sm:basis-0 sm:flex-1">
        <h1 className="flex items-center gap-2.5 text-[22px] font-semibold tracking-tight lg:text-2xl">
          <span
            aria-hidden="true"
            className="h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: program.color }}
          />
          <span className="truncate">{program.name}</span>
        </h1>
        <p
          data-testid="loyalty-program-subtitle"
          className="text-xs text-muted-foreground tabular-nums lg:text-[13px]"
        >
          {subtitle}
        </p>
      </div>
      <button type="button" onClick={() => setSimulating(true)} className={SECONDARY_BUTTON}>
        Simular compra
      </button>
      <button type="button" onClick={() => setEditing(true)} className={SECONDARY_BUTTON}>
        Editar programa
      </button>
      <button
        type="button"
        onClick={onNewTransaction}
        className="inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 lg:h-9 lg:rounded-lg lg:px-3.5"
      >
        + Nova transação
      </button>

      <LoyaltyPurchaseSimulator
        open={simulating}
        program={program}
        summary={summary}
        onClose={() => setSimulating(false)}
      />
      <LoyaltyProgramEditDialog
        open={editing}
        program={program}
        onClose={() => setEditing(false)}
        onSuccess={() => {
          setEditing(false);
          router.refresh();
          toast.success("Programa atualizado.");
        }}
      />
    </header>
  );
}
