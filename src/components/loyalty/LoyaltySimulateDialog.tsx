"use client";

import { useState } from "react";
import { LoyaltyPurchaseSimulator } from "./LoyaltyPurchaseSimulator";

export type SimulateProgram = {
  id: string;
  name: string;
  referenceMinPer1kBrl: number | null;
  referenceMaxPer1kBrl: number | null;
  currentLotsPoints: number;
  currentLotsCostBrl: number;
  avgRedeemValuePer1k: number | null;
};

type Props = {
  open: boolean;
  programs: SimulateProgram[];
  onClose: () => void;
};

/** The miles-purchase simulator with a program picker, opened from the Milhas screen. */
export function LoyaltySimulateDialog({ open, programs, onClose }: Props) {
  const [programId, setProgramId] = useState(programs[0]?.id ?? "");
  const program = programs.find((p) => p.id === programId) ?? programs[0];
  if (!program) return null;

  return (
    <LoyaltyPurchaseSimulator
      open={open}
      program={program}
      summary={program}
      onClose={onClose}
      picker={
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium" htmlFor="sim-program">
            Programa
          </label>
          <select
            id="sim-program"
            value={program.id}
            onChange={(e) => setProgramId(e.target.value)}
            className="rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      }
    />
  );
}
