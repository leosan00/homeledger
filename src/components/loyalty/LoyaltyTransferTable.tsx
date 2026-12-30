"use client";

import { TablePagination } from "@/components/ui/table-pagination";
import { formatDatePtBR } from "@/lib/format-date";
import { usePagination } from "@/lib/pagination";
import type { OverviewTransfer } from "./loyaltyOverview.types";
import { formatPoints, formatSignedPoints, transferBonusPercent } from "./loyaltyScreen";

type Program = { id: string; name: string; color: string };

type Props = {
  transfers: OverviewTransfer[];
  programs: Program[];
};

const HEAD = "border-b border-border px-4 py-2 font-medium";
const CELL = "border-b border-border px-4 py-3";

/** Every transfer between programs, newest first, as the history of the Milhas screen. */
export function LoyaltyTransferTable({ transfers, programs }: Props) {
  const byId = new Map(programs.map((p) => [p.id, p]));
  const pagination = usePagination(transfers);

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="px-5 pb-2 pt-4">
        <h2 className="m-0 text-base font-semibold tracking-tight">Transferências anteriores</h2>
      </div>
      {transfers.length === 0 ? (
        <p className="m-0 px-5 pb-5 text-sm text-muted-foreground">
          Nenhuma transferência registrada ainda.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th scope="col" className={`${HEAD} text-left`}>
                  Data
                </th>
                <th scope="col" className={`${HEAD} w-[40%] text-left`}>
                  Programas
                </th>
                <th scope="col" className={`${HEAD} text-right`}>
                  Enviados
                </th>
                <th scope="col" className={`${HEAD} text-right`}>
                  Bônus
                </th>
                <th scope="col" className={`${HEAD} text-right`}>
                  Recebidos
                </th>
              </tr>
            </thead>
            <tbody>
              {pagination.rows.map((t) => (
                <tr key={t.id} className="hover:bg-muted/40 [&:last-child>*]:border-b-0">
                  <td className={`${CELL} whitespace-nowrap text-muted-foreground tabular-nums`}>
                    {formatDatePtBR(t.transferDate)}
                  </td>
                  <th scope="row" className={`${CELL} text-left font-medium`}>
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <ProgramName program={byId.get(t.fromProgramId)} />
                      <span className="text-muted-foreground">→</span>
                      <ProgramName program={byId.get(t.toProgramId)} />
                    </span>
                    {t.description && (
                      <span className="block text-xs font-normal text-muted-foreground">
                        {t.description}
                      </span>
                    )}
                  </th>
                  <td className={`${CELL} text-right tabular-nums`}>
                    {formatPoints(t.pointsSent)}
                  </td>
                  <td className={`${CELL} text-right tabular-nums`}>
                    {transferBonusPercent(t.pointsSent, t.pointsReceived)}
                  </td>
                  <td className={`${CELL} text-right font-semibold tabular-nums`}>
                    {formatSignedPoints(t.pointsReceived)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {transfers.length > 0 && (
        <div className="border-t border-border px-4 py-3">
          <TablePagination {...pagination} />
        </div>
      )}
    </section>
  );
}

function ProgramName({ program }: { program: Program | undefined }) {
  if (!program) return <span>Programa removido</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden="true"
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: program.color }}
      />
      {program.name}
    </span>
  );
}
