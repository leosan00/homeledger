import { Select } from "@/components/ui/select";
import { INCOME_PREFIX, INCOME_SOURCES, PAYMENT_METHODS } from "./paymentOptions";
import { cardPayment } from "./types";

type Props = {
  value: string;
  onChange: (value: string) => void;
  cards: { id: string; name: string }[];
  disabled?: boolean;
  id?: string;
  className?: string;
  /** Adds the income sources: in a row, this one field also says it is an income. */
  includeIncome?: boolean;
};

/**
 * Payment methods and the household's cards in one list; a card makes the row a card purchase.
 * With `includeIncome`, income sources too, which make the row an income.
 */
export function PaymentSelect({
  value,
  onChange,
  cards,
  disabled,
  id,
  className,
  includeIncome = false,
}: Props) {
  return (
    <Select
      id={id}
      aria-label={includeIncome ? "Pagamento / Fonte" : "Pagamento"}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={className}
    >
      <optgroup label="Formas de pagamento">
        {PAYMENT_METHODS.map((m) => (
          <option key={m.value} value={m.value}>
            {m.label}
          </option>
        ))}
      </optgroup>
      {cards.length > 0 && (
        <optgroup label="Cartões de crédito">
          {cards.map((c) => (
            <option key={c.id} value={cardPayment(c.id)}>
              {c.name}
            </option>
          ))}
        </optgroup>
      )}
      {includeIncome && (
        <optgroup label="Receitas">
          {INCOME_SOURCES.map((s) => (
            <option key={s.value} value={`${INCOME_PREFIX}${s.value}`}>
              {s.label}
            </option>
          ))}
        </optgroup>
      )}
    </Select>
  );
}
