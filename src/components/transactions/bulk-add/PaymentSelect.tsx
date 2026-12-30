import { Select } from "@/components/ui/select";
import { PAYMENT_METHODS } from "./paymentOptions";
import { cardPayment } from "./types";

type Props = {
  value: string;
  onChange: (value: string) => void;
  cards: { id: string; name: string }[];
  disabled?: boolean;
  id?: string;
  className?: string;
};

/** Payment methods and the household's cards in one list; a card makes the row a card purchase. */
export function PaymentSelect({ value, onChange, cards, disabled, id, className }: Props) {
  return (
    <Select
      id={id}
      aria-label="Pagamento"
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
    </Select>
  );
}
