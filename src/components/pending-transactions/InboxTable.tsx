"use client";

import { Check, X } from "lucide-react";
import { useMoney } from "@/components/dashboard/useMoney";
import { shortDate } from "@/components/transactions/ledgerRows";
import { CategoryCombobox } from "@/components/ui/category-combobox";
import { cn } from "@/lib/utils";
import { CategoryChip, PaymentFields } from "./InboxFields";
import { type Draft, type Drafts, isReady } from "./inboxModel";
import type { PendingItem, ReviewCard } from "./pendingTransactionForm";
import type { InboxCategory } from "./useInbox";

type Props = {
  items: PendingItem[];
  drafts: Drafts;
  cards: ReviewCard[];
  categories: InboxCategory[];
  personName: (id: string) => string;
  selected: Set<string>;
  onSelect: (ids: string[], checked: boolean) => void;
  onDraft: (ids: string[], patch: Partial<Draft>) => void;
  onResolve: (confirmIds: string[], discardIds: string[]) => void;
  busy: boolean;
};

const cell = "border-b border-border px-3.5 py-[11px] align-middle";
/** Square icon buttons at the height of the category chip, so the row reads as one line. */
const rowAction =
  "grid h-[30px] w-[30px] place-items-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-95 disabled:pointer-events-none disabled:opacity-40";
const head = "px-3.5 py-2 text-left text-xs font-medium text-muted-foreground";

function SelectionBar({ props, readySelected }: { props: Props; readySelected: string[] }) {
  const { selected, categories, onDraft, onResolve, onSelect, busy } = props;
  const ids = Array.from(selected);
  const barButton =
    "h-[30px] rounded-lg border border-primary bg-card px-3 text-[13px] font-semibold text-accent-foreground transition-colors hover:bg-background disabled:opacity-50";
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b border-border bg-accent px-3.5 py-2.5 text-sm text-accent-foreground">
      <span className="font-semibold tabular-nums">
        {ids.length} {ids.length === 1 ? "selecionada" : "selecionadas"}
      </span>
      <CategoryCombobox
        categories={categories}
        value=""
        hideNone
        onChange={(categoryId) => categoryId && onDraft(ids, { categoryId })}
        className={barButton}
        trigger="Categorizar…"
      />
      <button
        type="button"
        className={barButton}
        disabled={busy || readySelected.length === 0}
        onClick={() => onResolve(readySelected, [])}
      >
        Confirmar {readySelected.length}
      </button>
      <button
        type="button"
        className={barButton}
        disabled={busy}
        onClick={() => onResolve([], ids)}
      >
        Descartar {ids.length}
      </button>
      <button
        type="button"
        className="text-[13px] underline-offset-2 hover:underline"
        onClick={() => onSelect(ids, false)}
      >
        Limpar seleção
      </button>
      <span className="flex-1" />
      <span className="text-[13px]">
        Atalho:{" "}
        <kbd className="rounded border border-accent-foreground px-1.5 font-mono text-xs">↵</kbd>{" "}
        confirma a linha
      </span>
    </div>
  );
}

function Row({ item, props }: { item: PendingItem; props: Props }) {
  const { brl } = useMoney();
  const { drafts, cards, categories, personName, selected, onSelect, onDraft, onResolve, busy } =
    props;
  const draft = drafts[item.id];
  const ready = isReady(item, draft, cards);
  const update = (patch: Partial<Draft>) => onDraft([item.id], patch);

  return (
    <tr
      className="transition-colors hover:bg-background focus-within:bg-background"
      onKeyDown={(e) => {
        // Enter confirms the row, unless it is meant for a control inside it.
        if (e.key !== "Enter" || e.target !== e.currentTarget) return;
        e.preventDefault();
        if (ready && !busy) onResolve([item.id], []);
      }}
      tabIndex={0}
      aria-label={`${item.merchant}, ${brl(item.amount)}`}
    >
      <td className={cn(cell, "w-11 pr-0")}>
        <input
          type="checkbox"
          aria-label={`Selecionar ${item.merchant}`}
          checked={selected.has(item.id)}
          onChange={(e) => onSelect([item.id], e.target.checked)}
          className="h-4 w-4 accent-[hsl(var(--primary))]"
        />
      </td>
      <td className={cn(cell, "w-20 whitespace-nowrap text-muted-foreground tabular-nums")}>
        {shortDate(item.occurredOn.slice(0, 10))}
      </td>
      <th scope="row" className={cn(cell, "text-left font-medium")}>
        <span className="flex flex-col gap-0.5">
          <span>{item.merchant}</span>
          {item.cardName && (
            <span className="text-xs font-normal text-muted-foreground">
              Carteira: {item.cardName}
            </span>
          )}
        </span>
      </th>
      <td className={cn(cell, "w-44")}>
        <PaymentFields item={item} draft={draft} cards={cards} onChange={update} compact />
      </td>
      <td className={cn(cell, "max-w-56")}>
        <CategoryChip
          item={item}
          draft={draft}
          categories={categories}
          onChange={(categoryId) => update({ categoryId })}
        />
      </td>
      <td className={cn(cell, "whitespace-nowrap")}>{personName(item.personId)}</td>
      <td className={cn(cell, "whitespace-nowrap text-right font-semibold tabular-nums")}>
        − {brl(item.amount)}
      </td>
      <td className={cn(cell, "w-[84px] pl-0 text-right")}>
        <span className="inline-flex gap-1.5">
          <button
            type="button"
            className={cn(
              rowAction,
              "border-primary/25 bg-accent text-accent-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground",
            )}
            aria-label={`Confirmar ${item.merchant}`}
            title={ready ? "Confirmar" : "Escolha a categoria e a fatura para confirmar"}
            disabled={busy || !ready}
            onClick={() => onResolve([item.id], [])}
          >
            <Check className="h-4 w-4" strokeWidth={2.4} />
          </button>
          <button
            type="button"
            className={cn(
              rowAction,
              "border-border bg-card text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive",
            )}
            aria-label={`Descartar ${item.merchant}`}
            title="Descartar"
            disabled={busy}
            onClick={() => onResolve([], [item.id])}
          >
            <X className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </span>
      </td>
    </tr>
  );
}

/** Desktop inbox: one row per purchase, editable in place, with bulk actions on the selection. */
export function InboxTable(props: Props) {
  const { items, drafts, cards, selected, onSelect } = props;
  const allSelected = items.length > 0 && items.every((item) => selected.has(item.id));
  const readySelected = items
    .filter((item) => selected.has(item.id) && isReady(item, drafts[item.id], cards))
    .map((item) => item.id);

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      {selected.size > 0 && <SelectionBar props={props} readySelected={readySelected} />}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th scope="col" className={cn(head, "w-11 pr-0")}>
                <input
                  type="checkbox"
                  aria-label="Selecionar todas"
                  checked={allSelected}
                  onChange={(e) =>
                    onSelect(
                      items.map((item) => item.id),
                      e.target.checked,
                    )
                  }
                  className="h-4 w-4 accent-[hsl(var(--primary))]"
                />
              </th>
              <th scope="col" className={head}>
                Data
              </th>
              <th scope="col" className={head}>
                Descrição
              </th>
              <th scope="col" className={head}>
                Pago com
              </th>
              <th scope="col" className={head}>
                Categoria
              </th>
              <th scope="col" className={head}>
                Pessoa
              </th>
              <th scope="col" className={cn(head, "text-right")}>
                Valor
              </th>
              <th scope="col" className={head}>
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="[&_tr:last-child_td]:border-b-0 [&_tr:last-child_th]:border-b-0">
            {items.map((item) => (
              <Row key={item.id} item={item} props={props} />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
