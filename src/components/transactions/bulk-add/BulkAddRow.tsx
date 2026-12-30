"use client";

import { Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryCombobox } from "@/components/ui/category-combobox";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { Category, Person } from "../types";
import { CardRowDetails } from "./CardRowDetails";
import { PaymentSelect } from "./PaymentSelect";
import { PersonSelect } from "./PersonSelect";
import { INCOME_SOURCES } from "./paymentOptions";
import { RowField } from "./RowField";
import { RowError, RowStatusIcon } from "./RowStatus";
import { TypeToggle } from "./TypeToggle";
import { type BulkRow, cardIdOf, paymentPatch, totalPatch } from "./types";

/** # · Tipo · Data · Descrição · Categoria · Pagamento/Fonte · Pessoa · Valor · ações */
export const BULK_ROW_GRID =
  "lg:grid-cols-[1.25rem_4rem_8rem_minmax(8.5rem,2fr)_minmax(7rem,1.2fr)_minmax(8rem,1.2fr)_minmax(6rem,0.8fr)_7.5rem_4.25rem]";
export const BULK_ROW_COLUMNS = [
  "#",
  "Tipo",
  "Data",
  "Descrição",
  "Categoria",
  "Pagamento",
  "Pessoa",
  "Valor (R$)",
  "",
];

type Props = {
  row: BulkRow;
  index: number;
  people: Person[];
  categories: Category[];
  cards: { id: string; name: string; closureDay: number | null }[];
  onChange: (patch: Partial<BulkRow>) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  /** Enter in one of the row's own text fields: go to the next row, making one if needed. */
  onEnter: () => void;
  disabled?: boolean;
};

export function descriptionInputId(clientId: string): string {
  return `bulk-description-${clientId}`;
}

type FieldProps = { row: BulkRow; locked: boolean; onChange: (patch: Partial<BulkRow>) => void };
type Card = Props["cards"][number];

/**
 * Enter in one of the row's own inputs. Popovers render in a portal: their search fields bubble
 * here through React but are not inside the row, so they keep Enter for themselves.
 */
function isRowEnter(e: React.KeyboardEvent<HTMLDivElement>): boolean {
  const target = e.target as HTMLElement;
  if (e.key !== "Enter" || e.nativeEvent.isComposing) return false;
  return target.tagName === "INPUT" && e.currentTarget.contains(target);
}

export function BulkAddRow({
  row,
  index,
  people,
  categories,
  cards,
  onChange,
  onRemove,
  onDuplicate,
  onEnter,
  disabled = false,
}: Props) {
  const locked = disabled || row.status === "loading" || row.status === "success";
  const cardId = cardIdOf(row);
  const card = cards.find((c) => c.id === cardId);
  const field = { row, locked, onChange };

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!isRowEnter(e)) return;
    e.preventDefault();
    onEnter();
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Enter is caught from the inputs inside
    <div
      data-testid="bulk-add-row"
      onKeyDown={handleKeyDown}
      className={cn(
        "grid grid-cols-2 items-center gap-x-1.5 gap-y-2 px-3 py-3 transition-colors duration-100 hover:bg-muted/50 motion-reduce:transition-none lg:py-2",
        BULK_ROW_GRID,
        row.status === "success" && "opacity-70",
      )}
    >
      <span className="order-1 text-[13px] font-medium tabular-nums text-muted-foreground lg:order-none lg:font-normal">
        <span className="lg:hidden">Lançamento </span>
        {index + 1}
      </span>

      <RowField label="Tipo" className="order-3 col-span-2 lg:order-none lg:col-span-1">
        <TypeToggle value={row.type} onChange={(type) => onChange({ type })} disabled={locked} />
      </RowField>

      <RowField label="Data" className="order-6 lg:order-none">
        <DatePicker
          value={row.date}
          onChange={(date) => onChange({ date })}
          ariaLabel="Data"
          disabled={locked}
        />
      </RowField>

      <RowField label="Descrição" className="order-4 col-span-2 lg:order-none lg:col-span-1">
        <Input
          id={descriptionInputId(row.clientId)}
          aria-label="Descrição"
          value={row.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Descrição"
          disabled={locked}
        />
      </RowField>

      <RowField label="Categoria" className="order-7 col-span-2 lg:order-none lg:col-span-1">
        <CategoryCombobox
          categories={categories}
          value={row.categoryId}
          onChange={(categoryId) => onChange({ categoryId })}
          disabled={locked}
        />
      </RowField>

      <PaymentField {...field} cards={cards} />

      <RowField label="Pessoa" className="order-9 lg:order-none">
        <PersonSelect
          value={row.personId}
          onChange={(personId) => onChange({ personId })}
          people={people}
          disabled={locked}
        />
      </RowField>

      <AmountField {...field} isCard={Boolean(card)} />

      <RowActions
        row={row}
        locked={locked}
        disabled={disabled}
        onDuplicate={onDuplicate}
        onRemove={onRemove}
      />

      <RowExtras {...field} card={card} />
    </div>
  );
}

/** Pagamento for an expense (methods and cards), Fonte for an income. */
function PaymentField({ row, locked, onChange, cards }: FieldProps & { cards: Card[] }) {
  if (row.type === "income") {
    return (
      <RowField label="Fonte" className="order-8 lg:order-none">
        <Select
          aria-label="Fonte"
          value={row.source}
          onChange={(e) => onChange({ source: e.target.value })}
          disabled={locked}
        >
          {INCOME_SOURCES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </RowField>
    );
  }
  return (
    <RowField label="Pagamento" className="order-8 lg:order-none">
      <PaymentSelect
        value={row.payment}
        onChange={(payment) => onChange(paymentPatch(row, payment))}
        cards={cards}
        disabled={locked}
      />
    </RowField>
  );
}

function AmountField({ row, locked, onChange, isCard }: FieldProps & { isCard: boolean }) {
  const label = isCard ? "Valor total" : "Valor";
  return (
    <RowField label={label} className="order-5 lg:order-none">
      <CurrencyInput
        aria-label={label}
        value={row.amount}
        onChange={(v) => onChange(totalPatch(row, v))}
        placeholder="R$ 0,00"
        disabled={locked}
        className={cn(
          "text-right font-semibold tracking-tight tabular-nums",
          row.type === "income" && "text-income",
        )}
      />
    </RowField>
  );
}

function RowActions({
  row,
  locked,
  disabled,
  onDuplicate,
  onRemove,
}: {
  row: BulkRow;
  locked: boolean;
  disabled: boolean;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="order-2 flex items-center justify-end gap-0.5 lg:order-none">
      <RowStatusIcon status={row.status} isDuplicate={row.isDuplicate} />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onDuplicate}
        disabled={disabled || row.status === "loading"}
        aria-label="Copiar linha"
        title="Nova linha igual a esta, sem o valor"
        className="h-8 w-8 text-muted-foreground"
      >
        <Copy className="h-3.5 w-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onRemove}
        disabled={locked}
        aria-label="Remover linha"
        className="h-8 w-8 text-muted-foreground"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}

/** The line under the fields: a card purchase's installments and bill, and what went wrong. */
function RowExtras({ row, locked, onChange, card }: FieldProps & { card: Card | undefined }) {
  if (!card && row.status !== "error") return null;
  return (
    <div className="order-10 col-span-2 flex flex-col gap-2 lg:order-none lg:col-[4/-1]">
      {card && (
        <CardRowDetails
          row={row}
          closureDay={card.closureDay}
          locked={locked}
          onChange={onChange}
        />
      )}
      <RowError
        status={row.status}
        error={row.error}
        fallback="Não foi possível salvar esta linha."
      />
    </div>
  );
}
