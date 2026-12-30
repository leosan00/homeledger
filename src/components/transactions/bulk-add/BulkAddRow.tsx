"use client";

import { Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Category, Person } from "../types";
import { CardRowDetails } from "./CardRowDetails";
import { PaymentSelect } from "./PaymentSelect";
import { PersonSelect } from "./PersonSelect";
import { RowCategory } from "./RowCategory";
import { RowField } from "./RowField";
import { RowSplit } from "./RowSplit";
import { RowError, RowStatusIcon } from "./RowStatus";
import { type BulkRow, cardIdOf, methodPatch, methodValue, totalPatch } from "./types";

/** # · Data · Descrição · Categoria · Pagamento / Fonte · Pessoa · Valor · ações */
export const BULK_ROW_GRID =
  "lg:grid-cols-[1.25rem_8rem_minmax(8.5rem,1.4fr)_minmax(11.5rem,1.6fr)_minmax(8rem,1.2fr)_minmax(6rem,0.8fr)_7.5rem_4.25rem]";
export const BULK_ROW_COLUMNS = [
  "#",
  "Data",
  "Descrição",
  "Categoria",
  "Pagamento / Fonte",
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
        <RowCategory
          categories={categories}
          value={row.categoryId}
          onChange={(categoryId) => onChange({ categoryId })}
          disabled={locked}
        />
      </RowField>

      <PaymentField {...field} cards={cards} />

      <PersonField {...field} people={people} isSplit={Boolean(card && row.splits)} />

      <AmountField {...field} isCard={Boolean(card)} />

      <RowActions
        row={row}
        locked={locked}
        disabled={disabled}
        onDuplicate={onDuplicate}
        onRemove={onRemove}
      />

      <RowExtras {...field} card={card} people={people} />
    </div>
  );
}

/** How an expense was paid, or where an income came from: the choice also sets which it is. */
function PaymentField({ row, locked, onChange, cards }: FieldProps & { cards: Card[] }) {
  return (
    <RowField label="Pagamento / Fonte" className="order-8 lg:order-none">
      <PaymentSelect
        value={methodValue(row)}
        onChange={(value) => onChange(methodPatch(row, value))}
        cards={cards}
        disabled={locked}
        includeIncome
      />
    </RowField>
  );
}

function splitCountLabel(count: number): string {
  if (count === 0) return "A definir";
  return count === 1 ? "1 pessoa" : `${count} pessoas`;
}

/** Who the entry belongs to. A split names its people under the row, so here it only counts them. */
function PersonField({
  row,
  locked,
  onChange,
  people,
  isSplit,
}: FieldProps & { people: Person[]; isSplit: boolean }) {
  return (
    <RowField label="Pessoa" className="order-9 lg:order-none">
      {isSplit ? (
        <span className="flex h-9 items-center truncate text-sm text-muted-foreground">
          {splitCountLabel(row.splits?.length ?? 0)}
        </span>
      ) : (
        <PersonSelect
          value={row.personId}
          onChange={(personId) => onChange({ personId })}
          people={people}
          disabled={locked}
        />
      )}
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

/** Under the fields: a card purchase's installments, bill and split, and what went wrong. */
function RowExtras({
  row,
  locked,
  onChange,
  card,
  people,
}: FieldProps & { card: Card | undefined; people: Person[] }) {
  if (!card && row.status !== "error") return null;
  return (
    <div className="order-10 col-span-2 flex flex-col gap-2 lg:order-none lg:col-[3/-1]">
      {card && (
        <>
          <CardRowDetails
            row={row}
            closureDay={card.closureDay}
            locked={locked}
            onChange={onChange}
          />
          <RowSplit row={row} people={people} locked={locked} onChange={onChange} />
        </>
      )}
      <RowError
        status={row.status}
        error={row.error}
        fallback="Não foi possível salvar esta linha."
      />
    </div>
  );
}
