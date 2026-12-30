import { CurrencyInput } from "@/components/ui/currency-input";
import { MonthPicker } from "@/components/ui/month-picker";
import { Select } from "@/components/ui/select";
import { describeInstallmentSplit } from "./installmentNote";
import { type BulkRow, countPatch, effectiveBillingMonth, installmentPatch } from "./types";

function roundingNote(split: string | null): string | null {
  const last = split?.split(" · ")[1];
  return last ?? null;
}

const COUNTS = Array.from({ length: 12 }, (_, i) => String(i + 1));

type Props = {
  closureDay: number | null;
  row: BulkRow;
  locked: boolean;
  onChange: (patch: Partial<BulkRow>) => void;
};

/**
 * The line under a card purchase: how many installments, what each one is, and which bill. The
 * bill starts on the one suggested from the card's closing day; with none, it must be picked.
 */
export function CardRowDetails({ row, closureDay, locked, onChange }: Props) {
  const split = parseInt(row.numberOfInstallments, 10) > 1;
  // The installment amount is already in its field; the note only adds a rounded last one.
  const note = roundingNote(describeInstallmentSplit(row.amount, row.numberOfInstallments));

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
      <span className="flex items-center gap-2">
        <span className="text-muted-foreground" aria-hidden="true">
          Parcelas
        </span>
        <Select
          aria-label="Número de parcelas"
          value={row.numberOfInstallments}
          onChange={(e) => onChange(countPatch(row, e.target.value))}
          disabled={locked}
          className="h-8 w-[4.5rem]"
        >
          {COUNTS.map((n) => (
            <option key={n} value={n}>
              {n}x
            </option>
          ))}
        </Select>
      </span>
      {split && (
        <span className="flex items-center gap-2">
          <span className="text-muted-foreground">de</span>
          <CurrencyInput
            aria-label="Valor da parcela"
            value={row.installmentAmount}
            onChange={(v) => onChange(installmentPatch(row, v))}
            placeholder="Valor da parcela"
            disabled={locked}
            className="h-8 w-32 font-semibold tracking-tight tabular-nums"
          />
        </span>
      )}
      {note && <span className="tabular-nums text-muted-foreground">{note}</span>}
      <span className="flex items-center gap-2">
        <span className="text-muted-foreground">Fatura</span>
        <MonthPicker
          ariaLabel="Fatura"
          value={effectiveBillingMonth(row, closureDay)}
          onChange={(billingMonth) => onChange({ billingMonth })}
          placeholder="Selecione a fatura"
          disabled={locked}
          className="h-8 w-44"
        />
      </span>
    </div>
  );
}
