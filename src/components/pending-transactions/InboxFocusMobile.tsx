"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useMoney } from "@/components/dashboard/useMoney";
import { shortDate } from "@/components/transactions/ledgerRows";
import { CategoryCombobox } from "@/components/ui/category-combobox";
import { getFullPath } from "@/lib/categoryUtils";
import { cn } from "@/lib/utils";
import { PaymentFields } from "./InboxFields";
import { type Draft, type Drafts, draftMonth, isReady, quickCategoryIds } from "./inboxModel";
import type { PendingItem, ReviewCard } from "./pendingTransactionForm";
import type { InboxCategory } from "./useInbox";

type Props = {
  items: PendingItem[];
  drafts: Drafts;
  cards: ReviewCard[];
  categories: InboxCategory[];
  personName: (id: string) => string;
  onDraft: (ids: string[], patch: Partial<Draft>) => void;
  onResolve: (confirmIds: string[], discardIds: string[], overrides?: Drafts) => Promise<boolean>;
  busy: boolean;
};

const QUICK_COUNT = 6;
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function paymentLabel(item: PendingItem, draft: Draft, cards: ReviewCard[]): string {
  const card = cards.find((c) => `card:${c.id}` === draft.choice);
  if (!card) {
    return { DEBIT_CARD: "Débito", PIX: "Pix", CASH: "Dinheiro" }[draft.choice] ?? draft.choice;
  }
  const month = draftMonth(item, draft, cards);
  return month ? `${card.name} · fatura ${MONTHS[Number(month.slice(5)) - 1]}` : card.name;
}

/** Phone inbox: one purchase at a time, confirm with the suggested category or pick another. */
export function InboxFocusMobile(props: Props) {
  const { items, drafts, cards, categories, personName, onDraft, onResolve, busy } = props;
  const { brl } = useMoney();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [doneCount, setDoneCount] = useState(0);

  // Skipped purchases go to the back of the queue.
  const queue = [
    ...items.filter((i) => !skipped.includes(i.id)),
    ...skipped.flatMap((id) => items.filter((i) => i.id === id)),
  ];
  const item = queue[0];
  if (!item) return null;

  const draft = drafts[item.id];
  const total = items.length + doneCount;
  const position = doneCount + 1;
  const categoryName = draft.categoryId ? getFullPath(draft.categoryId, categories) : "";
  const suggested = draft.categoryId !== "" && draft.categoryId === item.suggestedCategoryId;
  const quick = quickCategoryIds(items, categories, QUICK_COUNT).filter(
    (id) => id !== draft.categoryId,
  );

  async function confirmWith(categoryId: string) {
    if (categoryId !== draft.categoryId) onDraft([item.id], { categoryId });
    const chosen = { ...draft, categoryId };
    if (!isReady(item, chosen, cards)) {
      setPaymentOpen(true);
      return;
    }
    if (await onResolve([item.id], [], { [item.id]: chosen })) next();
  }

  async function discard() {
    if (await onResolve([], [item.id])) next();
  }

  function next() {
    setDoneCount((n) => n + 1);
    setPaymentOpen(false);
    setSkipped((s) => s.filter((id) => id !== item.id));
  }

  function skip() {
    setPaymentOpen(false);
    setSkipped((s) => [...s.filter((id) => id !== item.id), item.id]);
  }

  const tile =
    "h-12 truncate rounded-xl border border-border bg-card px-2 text-[15px] transition-colors active:bg-background disabled:opacity-50";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-xs text-muted-foreground tabular-nums">
          {position} de {total}
        </span>
        <div
          role="progressbar"
          aria-label="Progresso da caixa de entrada"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={doneCount}
          className="h-1.5 overflow-hidden rounded-full bg-surface-2"
        >
          <div
            className="h-full bg-primary transition-[width]"
            style={{ width: `${(doneCount / total) * 100}%` }}
          />
        </div>
      </div>

      <section className="flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted-foreground">
            {shortDate(item.occurredOn.slice(0, 10))} · {item.cardName || "Cartão não informado"} ·{" "}
            {personName(item.personId)}
          </span>
          <h2 className="text-xl font-semibold">{item.merchant}</h2>
        </div>
        <span className="text-[34px] font-semibold tracking-tight tabular-nums">
          − {brl(item.amount)}
        </span>

        <button
          type="button"
          onClick={() => setPaymentOpen((open) => !open)}
          aria-expanded={paymentOpen}
          className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-left text-sm"
        >
          <span>
            <span className="text-muted-foreground">Pagamento: </span>
            {paymentLabel(item, draft, cards)}
          </span>
          <ChevronDown
            className={cn("h-4 w-4 shrink-0 transition-transform", paymentOpen && "rotate-180")}
            aria-hidden="true"
          />
        </button>
        {paymentOpen && (
          <PaymentFields
            item={item}
            draft={draft}
            cards={cards}
            onChange={(patch) => onDraft([item.id], patch)}
          />
        )}

        {categoryName ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => confirmWith(draft.categoryId)}
            className="flex h-[52px] items-center justify-center gap-2 rounded-[14px] bg-primary px-4 text-base font-semibold text-primary-foreground disabled:opacity-60"
          >
            <Check className="h-[18px] w-[18px] shrink-0" strokeWidth={2.6} aria-hidden="true" />
            <span className="truncate">Confirmar {categoryName}</span>
          </button>
        ) : (
          <CategoryCombobox
            categories={categories}
            value=""
            hideNone
            onChange={(id) => id && onDraft([item.id], { categoryId: id })}
            className="flex h-[52px] w-full items-center justify-center rounded-[14px] border border-dashed border-warning bg-warning-bg text-base font-semibold text-warning"
            trigger="Escolher categoria"
          />
        )}
        {suggested && (
          <span className="text-center text-xs text-muted-foreground">
            Sugerida pelas compras anteriores nesta loja
          </span>
        )}
      </section>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] text-muted-foreground">Ou confirmar com outra categoria</span>
        <div className="grid grid-cols-3 gap-2">
          {quick.slice(0, QUICK_COUNT - 1).map((id) => (
            <button
              key={id}
              type="button"
              disabled={busy}
              className={tile}
              onClick={() => confirmWith(id)}
            >
              {categories.find((c) => c.id === id)?.name}
            </button>
          ))}
          <CategoryCombobox
            categories={categories}
            value=""
            hideNone
            onChange={(id) => id && confirmWith(id)}
            className={tile}
            trigger="Outra…"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={skip}
          disabled={queue.length < 2}
          className="h-12 flex-1 rounded-xl border border-border text-[15px] disabled:opacity-50"
        >
          Pular
        </button>
        <button
          type="button"
          onClick={discard}
          disabled={busy}
          className="h-12 flex-1 rounded-xl border border-border text-[15px] disabled:opacity-50"
        >
          Descartar
        </button>
      </div>
    </div>
  );
}
