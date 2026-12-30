"use client";

import { useEffect, useState } from "react";
import { usePrivacy } from "@/components/layout/PrivacyProvider";
import { DatePicker } from "@/components/ui/date-picker";
import { SheetFooter } from "@/components/ui/sheet";
import { maskCurrency } from "@/lib/maskCurrency";
import {
  formatPoints,
  formatSignedPoints,
  pointsReceivedWithBonus,
  quickTransferAmounts,
} from "./loyaltyScreen";

type Program = { id: string; name: string; type: string; color?: string };

type TransferPreview = { pointsReceived: number; destinationCostPer1k: number | null };

function computeTransferPreview(
  sourceAvgCostPer1k: number | null,
  pointsSent: string,
  bonusPercent: string,
): TransferPreview {
  const sentNum = Number(pointsSent) || 0;
  const bonusNum = Number(bonusPercent) || 0;
  const pointsReceived = pointsReceivedWithBonus(sentNum, bonusNum);
  const estimatedCostBrl = sourceAvgCostPer1k ? (sourceAvgCostPer1k * sentNum) / 1000 : 0;
  const destinationCostPer1k =
    sentNum > 0 && pointsReceived > 0 && sourceAvgCostPer1k
      ? (estimatedCostBrl / pointsReceived) * 1000
      : null;
  return { pointsReceived, destinationCostPer1k };
}

type Props = {
  programs: Program[];
  onSuccess: () => void;
  personId?: string;
  /** Current balance per program id; enables the amount shortcuts and the before/after summary. */
  balances?: Record<string, number>;
};

export function LoyaltyTransferForm({ programs, onSuccess, personId, balances }: Props) {
  const { hidden } = usePrivacy();
  const formatBrl = (value: number) =>
    maskCurrency(value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), hidden);
  const today = new Date().toISOString().slice(0, 10);
  const [fromProgramId, setFromProgramId] = useState(programs[0]?.id ?? "");
  const [toProgramId, setToProgramId] = useState(programs[1]?.id ?? "");
  const [pointsSent, setPointsSent] = useState("");
  const [bonusPercent, setBonusPercent] = useState("0");
  const [date, setDate] = useState(today);
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sourceAvgCostPer1k, setSourceAvgCostPer1k] = useState<number | null>(null);

  useEffect(() => {
    if (!fromProgramId) return;
    let cancelled = false;
    fetch(`/api/loyalty/programs/${fromProgramId}/report`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled) setSourceAvgCostPer1k(d?.summary?.avgCostPer1kPoints ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, [fromProgramId]);

  const sentNum = Number(pointsSent) || 0;
  const { pointsReceived, destinationCostPer1k } = computeTransferPreview(
    sourceAvgCostPer1k,
    pointsSent,
    bonusPercent,
  );

  const fromProgram = programs.find((p) => p.id === fromProgramId);
  const toProgram = programs.find((p) => p.id === toProgramId);
  const sourceBalance = balances?.[fromProgramId];
  const isAirlineSource = fromProgram?.type === "AIRLINE";
  const destinationPrograms = programs.filter((p) => p.id !== fromProgramId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (fromProgramId === toProgramId) {
      setError("Programa de origem e destino devem ser diferentes.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/loyalty/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromProgramId,
          toProgramId,
          pointsSent: Number(pointsSent),
          pointsReceived,
          transferDate: date,
          description: description || null,
          personId: personId ?? null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Erro ao registrar transferência.");
        return;
      }
      onSuccess();
    } catch {
      setError("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium" htmlFor="transfer-from">
            De
          </label>
          <select
            id="transfer-from"
            value={fromProgramId}
            onChange={(e) => {
              setFromProgramId(e.target.value);
              if (toProgramId === e.target.value) {
                const other = programs.find((p) => p.id !== e.target.value);
                setToProgramId(other?.id ?? "");
              }
            }}
            className="rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium" htmlFor="transfer-to">
            Para
          </label>
          <select
            id="transfer-to"
            value={toProgramId}
            onChange={(e) => setToProgramId(e.target.value)}
            className="rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {destinationPrograms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isAirlineSource && (
        <p className="text-sm text-destructive rounded-md bg-destructive/10 px-3 py-2">
          Programas aéreos não podem transferir pontos para outros programas.
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium" htmlFor="transfer-points">
            Pontos enviados
          </label>
          <input
            id="transfer-points"
            type="number"
            min="1"
            value={pointsSent}
            onChange={(e) => setPointsSent(e.target.value)}
            required
            className="rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium" htmlFor="transfer-bonus">
            Bônus (%)
          </label>
          <input
            id="transfer-bonus"
            type="number"
            min="0"
            step="1"
            value={bonusPercent}
            onChange={(e) => setBonusPercent(e.target.value)}
            className="rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      <QuickAmounts balance={sourceBalance} onPick={(points) => setPointsSent(String(points))} />

      <TransferSummary
        from={fromProgram}
        to={toProgram}
        sent={sentNum}
        received={pointsReceived}
        balances={balances}
        destinationCost={destinationCostPer1k != null ? formatBrl(destinationCostPer1k) : "—"}
      />

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Data</span>
        <DatePicker value={date} onChange={setDate} required ariaLabel="Data" />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium" htmlFor="transfer-desc">
          Descrição
        </label>
        <input
          id="transfer-desc"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <SheetFooter>
        <button
          type="submit"
          disabled={loading || isAirlineSource}
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 sm:ml-auto sm:h-9 sm:w-auto sm:rounded-lg"
        >
          {loading ? "Salvando..." : "Registrar transferência"}
        </button>
      </SheetFooter>
    </form>
  );
}

function QuickAmounts({
  balance,
  onPick,
}: {
  balance: number | undefined;
  onPick: (points: number) => void;
}) {
  const amounts = quickTransferAmounts(balance ?? 0);
  if (amounts.length === 0) return null;
  return (
    <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
      <legend className="sr-only">Quantidades rápidas</legend>
      {amounts.map((amount) => (
        <button
          key={amount.label}
          type="button"
          onClick={() => onPick(amount.points)}
          className="h-8 rounded-lg border border-border bg-card px-3 text-[13px] tabular-nums transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {amount.label}
        </button>
      ))}
    </fieldset>
  );
}

type SummaryProps = {
  from: Program | undefined;
  to: Program | undefined;
  sent: number;
  received: number;
  balances: Record<string, number> | undefined;
  destinationCost: string;
};

/** What leaves and enters each program and, when balances are known, where they end up. */
function TransferSummary({ from, to, sent, received, balances, destinationCost }: SummaryProps) {
  return (
    <section
      aria-label="Resumo"
      className="flex flex-col gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm"
    >
      <SummaryRow
        label="Sai de"
        program={from}
        value={sent > 0 ? formatSignedPoints(-sent) : "—"}
      />
      <SummaryRow
        label="Entra em"
        program={to}
        value={received > 0 ? formatSignedPoints(received) : "—"}
        positive
      />
      {balances && from && to && (
        <div className="flex flex-col gap-1.5 border-t border-border pt-2">
          <BalanceAfter name={from.name} value={(balances[from.id] ?? 0) - sent} />
          <BalanceAfter name={to.name} value={(balances[to.id] ?? 0) + received} />
        </div>
      )}
      <div className="flex items-center justify-between border-t border-border pt-2">
        <span className="text-muted-foreground">Custo/1k pts (destino, estimado)</span>
        <span className="font-medium tabular-nums">{destinationCost}</span>
      </div>
    </section>
  );
}

function SummaryRow({
  label,
  program,
  value,
  positive,
}: {
  label: string;
  program: Program | undefined;
  value: string;
  positive?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="inline-flex items-center gap-2 text-muted-foreground">
        {label}
        {program && (
          <>
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: program.color }}
            />
            {program.name}
          </>
        )}
      </span>
      <span className={`font-semibold tabular-nums ${positive ? "text-income" : ""}`}>{value}</span>
    </div>
  );
}

function BalanceAfter({ name, value }: { name: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{name} depois</span>
      <span className={`font-medium tabular-nums ${value < 0 ? "text-destructive" : ""}`}>
        {formatPoints(value)}
      </span>
    </div>
  );
}
