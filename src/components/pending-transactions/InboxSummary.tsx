"use client";

import { useMoney } from "@/components/dashboard/useMoney";
import { shortDate } from "@/components/transactions/ledgerRows";
import type { summarize } from "./inboxModel";

const DAY_MS = 24 * 60 * 60 * 1000;

function arrivedLabel(createdAt: string, now: Date): string {
  const days = Math.floor((now.getTime() - new Date(createdAt).getTime()) / DAY_MS);
  if (days <= 0) return "chegou hoje";
  if (days === 1) return "chegou ontem";
  return `chegou há ${days} dias`;
}

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <section className="flex flex-1 basis-[220px] flex-col gap-1.5 rounded-xl border border-border bg-card px-[22px] py-[18px]">
      <h2 className="text-[13px] font-normal text-muted-foreground">{label}</h2>
      <span className="text-[26px] font-semibold tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground">{note}</span>
    </section>
  );
}

/** Three plain figures under the inbox table: what is ready, what still needs a category, how old. */
export function InboxSummary({
  summary,
  now = new Date(),
}: {
  summary: ReturnType<typeof summarize>;
  now?: Date;
}) {
  const { brl } = useMoney();
  const { count, categorized, uncategorized, oldest } = summary;
  return (
    <div className="flex flex-wrap gap-5">
      <Tile
        label="Com categoria"
        value={`${categorized} de ${count}`}
        note="sugerida pelas compras anteriores ou escolhida"
      />
      <Tile
        label="Sem categoria"
        value={`${uncategorized.count} ${uncategorized.count === 1 ? "compra" : "compras"}`}
        note={
          uncategorized.count > 0
            ? `${brl(uncategorized.amount)} esperando uma categoria`
            : "tudo pronto para confirmar"
        }
      />
      {oldest && (
        <Tile
          label="Mais antiga"
          value={shortDate(oldest.occurredOn.slice(0, 10))}
          note={arrivedLabel(oldest.createdAt, now)}
        />
      )}
    </div>
  );
}
