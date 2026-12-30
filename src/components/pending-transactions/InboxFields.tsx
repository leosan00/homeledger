"use client";

import { CategoryCombobox } from "@/components/ui/category-combobox";
import { MonthPicker } from "@/components/ui/month-picker";
import { Select } from "@/components/ui/select";
import { getFullPath } from "@/lib/categoryUtils";
import { cn } from "@/lib/utils";
import { type Draft, draftMonth } from "./inboxModel";
import {
  cardChoice,
  NON_CREDIT_OPTIONS,
  type PendingItem,
  type ReviewCard,
  requiresBillingMonth,
} from "./pendingTransactionForm";
import type { InboxCategory } from "./useInbox";

type FieldProps = {
  item: PendingItem;
  draft: Draft;
  cards: ReviewCard[];
  onChange: (patch: Partial<Draft>) => void;
  compact?: boolean;
};

/** "Pago com" select plus, for a credit card, the bill the purchase lands on. */
export function PaymentFields({ item, draft, cards, onChange, compact = false }: FieldProps) {
  const needsMonth = requiresBillingMonth(draft.choice);
  return (
    <div className={cn("flex gap-1.5", compact ? "flex-col" : "flex-col sm:flex-row")}>
      <Select
        aria-label={`Pago com · ${item.merchant}`}
        value={draft.choice}
        onChange={(e) => onChange({ choice: e.target.value, billingMonth: "" })}
        className={cn(compact && "h-8 px-2 text-[13px] sm:text-[13px]")}
      >
        <optgroup label="Sem cartão de crédito">
          {NON_CREDIT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </optgroup>
        {cards.length > 0 && (
          <optgroup label="Cartão de crédito">
            {cards.map((card) => (
              <option key={card.id} value={cardChoice(card.id)}>
                {card.name}
              </option>
            ))}
          </optgroup>
        )}
      </Select>
      {needsMonth && (
        <MonthPicker
          value={draftMonth(item, draft, cards)}
          onChange={(billingMonth) => onChange({ billingMonth })}
          placeholder="Mês da fatura"
          ariaLabel={`Fatura · ${item.merchant}`}
          className={cn(compact && "h-8 text-[13px]")}
        />
      )}
    </div>
  );
}

type ChipProps = {
  item: PendingItem;
  draft: Draft;
  categories: InboxCategory[];
  onChange: (categoryId: string) => void;
};

/** The category cell: the chosen category (marked when it came from history) or a call to pick one. */
export function CategoryChip({ item, draft, categories, onChange }: ChipProps) {
  const chosen = draft.categoryId ? getFullPath(draft.categoryId, categories) : "";
  const suggested = draft.categoryId !== "" && draft.categoryId === item.suggestedCategoryId;
  return (
    <CategoryCombobox
      categories={categories}
      value={draft.categoryId}
      onChange={onChange}
      ariaLabel={`Categoria · ${item.merchant}`}
      className={cn(
        "inline-flex h-[30px] max-w-full items-center gap-1.5 rounded-lg px-2.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        chosen
          ? "border border-border bg-card hover:bg-background"
          : "border border-dashed border-warning bg-warning-bg font-semibold text-warning",
      )}
      trigger={
        chosen ? (
          <>
            <span className="truncate">{chosen}</span>
            {suggested && <span className="shrink-0 text-xs text-muted-foreground">sugerida</span>}
          </>
        ) : (
          "Escolher categoria"
        )
      }
    />
  );
}
