"use client";

import { useMoney } from "@/components/dashboard/useMoney";
import type { OverviewCardAccrual, OverviewProgram } from "./loyaltyOverview.types";
import { formatSignedPoints } from "./loyaltyScreen";

type Props = {
  rows: OverviewCardAccrual[];
  programs: OverviewProgram[];
  usdBrlRate: number;
};

const decimal = (value: number, digits: number) =>
  value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Points each linked card should earn on this month's bill, estimated at a fixed dollar rate. */
export function LoyaltyCardAccrualTable({ rows, programs, usdBrlRate }: Props) {
  const { brl } = useMoney();
  const byId = new Map(programs.map((p) => [p.id, p]));

  return (
    <section className="min-w-0 flex-[3_1_520px] overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-baseline justify-between gap-3 px-5 pb-2 pt-4">
        <h2 className="m-0 text-base font-semibold tracking-tight">Acúmulo por cartão</h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          Cotação US$ {decimal(usdBrlRate, 2)}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th scope="col" className="border-b border-border px-4 py-2 text-left font-medium">
                Cartão
              </th>
              <th scope="col" className="border-b border-border px-4 py-2 text-left font-medium">
                Programa
              </th>
              <th scope="col" className="border-b border-border px-4 py-2 text-right font-medium">
                Pts por US$
              </th>
              <th scope="col" className="border-b border-border px-4 py-2 text-right font-medium">
                Gasto no mês
              </th>
              <th scope="col" className="border-b border-border px-4 py-2 text-right font-medium">
                Pontos
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const program = byId.get(row.programId);
              return (
                <tr key={row.cardId} className="hover:bg-muted/40 [&:last-child>*]:border-b-0">
                  <th
                    scope="row"
                    className="border-b border-border px-4 py-3 text-left font-medium"
                  >
                    {row.cardName}
                  </th>
                  <td className="border-b border-border px-4 py-3">
                    {program && (
                      <span
                        className="inline-flex items-center gap-2 font-medium"
                        style={{ color: program.color }}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: program.color }}
                        />
                        {program.name}
                      </span>
                    )}
                  </td>
                  <td className="border-b border-border px-4 py-3 text-right tabular-nums">
                    {decimal(row.pointsPerDollar, 1)}
                  </td>
                  <td className="border-b border-border px-4 py-3 text-right tabular-nums">
                    {brl(row.spendBrl)}
                  </td>
                  <td className="border-b border-border px-4 py-3 text-right font-semibold tabular-nums">
                    {row.points > 0 ? formatSignedPoints(row.points) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
