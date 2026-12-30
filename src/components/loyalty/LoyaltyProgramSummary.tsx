"use client";

import { usePrivacy } from "@/components/layout/PrivacyProvider";
import { maskCurrency } from "@/lib/maskCurrency";
import { formatBrl, formatPts } from "./loyaltyFormat";

type Summary = {
  currentBalance: number;
  totalInvested: number;
  avgCostPer1kPoints: number;
  totalValueRedeemed: number;
  totalExpired: number;
  overallRoi: number | null;
};

type Figure = { label: string; value: string; hint?: string };

function roiFigure(summary: Summary): Figure {
  if (summary.totalValueRedeemed === 0 || summary.overallRoi == null)
    return { label: "ROI", value: "—", hint: "sem resgates" };
  return {
    label: "ROI",
    value: `${summary.overallRoi.toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })}%`,
  };
}

/** Hairlines between figures: a 2-column grid on phones, one row from sm up. */
function borders(index: number): string {
  const classes = [];
  if (index % 2 === 1) classes.push("border-l");
  if (index >= 2) classes.push("border-t sm:border-t-0");
  if (index > 0 && index % 2 === 0) classes.push("sm:border-l");
  return classes.join(" ");
}

/** The program's figures in one card: balance, what was invested and redeemed, and the ROI. */
export function LoyaltyProgramSummary({ summary }: { summary: Summary }) {
  const { hidden } = usePrivacy();
  const money = (value: number) => maskCurrency(formatBrl(value), hidden);
  const figures: Figure[] = [
    { label: "Saldo", value: formatPts(summary.currentBalance) },
    { label: "Investido", value: money(summary.totalInvested) },
    {
      label: "Custo/1k",
      value: summary.avgCostPer1kPoints > 0 ? money(summary.avgCostPer1kPoints) : "—",
    },
    { label: "Resgatado", value: money(summary.totalValueRedeemed) },
    ...(summary.totalExpired > 0
      ? [{ label: "Expirados", value: formatPts(summary.totalExpired) }]
      : []),
    roiFigure(summary),
  ];

  return (
    <section
      aria-label="Resumo do programa"
      className="grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-card sm:flex"
    >
      {figures.map((f, index) => (
        <div
          key={f.label}
          className={`flex min-w-0 flex-1 flex-col gap-0.5 border-border px-5 py-4 ${borders(index)}`}
        >
          <span className="text-xs text-muted-foreground">{f.label}</span>
          <span className="truncate text-lg font-semibold tracking-tight tabular-nums">
            {f.value}
          </span>
          {f.hint && <span className="text-xs text-muted-foreground">{f.hint}</span>}
        </div>
      ))}
    </section>
  );
}
