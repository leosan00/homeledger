"use client";

import { Inbox, Info } from "lucide-react";
import { useMemo, useState } from "react";
import { useMoney } from "@/components/dashboard/useMoney";
import { Skeleton } from "@/components/ui/skeleton";
import { InboxFocusMobile } from "./InboxFocusMobile";
import { InboxSummary } from "./InboxSummary";
import { InboxTable } from "./InboxTable";
import { readyIds, summarize } from "./inboxModel";
import { useInbox } from "./useInbox";

function Header({ subtitle, children }: { subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-center gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 className="text-[22px] font-semibold tracking-tight lg:text-2xl">Caixa de entrada</h1>
        {subtitle && (
          <p className="text-xs text-muted-foreground tabular-nums lg:text-[13px]">{subtitle}</p>
        )}
      </div>
      {children}
    </header>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-12 text-center">
      <Inbox className="h-8 w-8 text-muted-foreground opacity-40" aria-hidden="true" />
      <p className="font-medium">Caixa vazia</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        As compras feitas com o Apple Pay aparecem aqui assim que o Atalho as envia.
      </p>
    </div>
  );
}

/** The inbox screen: purchases sent by the iPhone Shortcut wait here until confirmed or discarded. */
export function PendingTransactionsReview() {
  const { data, drafts, failed, busy, updateDraft, resolve } = useInbox();
  const { brl } = useMoney();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const peopleById = useMemo(
    () => new Map((data?.people ?? []).map((p) => [p.id, p.name])),
    [data?.people],
  );

  if (failed) {
    return (
      <div className="flex flex-col gap-5">
        <Header />
        <p role="alert" className="text-sm text-destructive">
          Não foi possível carregar a caixa de entrada. Recarregue a página.
        </p>
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="flex flex-col gap-5" aria-busy="true">
        <Header />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const { items, cards, categories } = data;
  if (items.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <Header subtitle="Nada esperando confirmação" />
        <EmptyState />
      </div>
    );
  }

  const summary = summarize(items, drafts);
  const ready = readyIds(items, drafts, cards);
  const live = new Set(items.map((i) => i.id));
  const selectedIds = new Set(Array.from(selected).filter((id) => live.has(id)));
  const personName = (id: string) => peopleById.get(id) ?? "—";

  function select(ids: string[], checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (checked) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  const subtitle = `${summary.count} ${summary.count === 1 ? "compra" : "compras"} · − ${brl(summary.total)}`;
  const shared = { items, drafts, cards, categories, personName, busy, onDraft: updateDraft };

  return (
    <div className="flex flex-col gap-5">
      <Header subtitle={subtitle}>
        <button
          type="button"
          disabled={busy || ready.length === 0}
          onClick={() => resolve(ready, [])}
          className="hidden h-9 items-center rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 lg:inline-flex"
        >
          {ready.length === 1 ? "Confirmar 1 pronta" : `Confirmar ${ready.length} prontas`}
        </button>
      </Header>

      <div className="hidden items-center gap-3 rounded-[10px] bg-accent px-4 py-3 text-sm text-accent-foreground lg:flex">
        <Info className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
        <span>
          Ao confirmar uma compra, a loja fica lembrada: na próxima vez ela já chega com a mesma
          categoria.
        </span>
      </div>

      <div className="hidden flex-col gap-5 lg:flex">
        <InboxTable
          {...shared}
          selected={selectedIds}
          onSelect={select}
          onResolve={(confirmIds, discardIds) => {
            resolve(confirmIds, discardIds);
          }}
        />
        <InboxSummary summary={summary} />
      </div>

      <div className="lg:hidden">
        <InboxFocusMobile {...shared} onResolve={resolve} />
      </div>
    </div>
  );
}
