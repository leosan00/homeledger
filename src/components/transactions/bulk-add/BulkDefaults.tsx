import { DatePicker } from "@/components/ui/date-picker";
import type { Person } from "../types";
import { PaymentSelect } from "./PaymentSelect";
import { PersonSelect } from "./PersonSelect";
import type { BulkDefaults as Defaults } from "./types";

type Props = {
  defaults: Defaults;
  onChange: (patch: Partial<Defaults>) => void;
  people: Person[];
  cards: { id: string; name: string }[];
  disabled: boolean;
};

/** What new rows start with. Rows nobody has typed in yet follow along when these change. */
export function BulkDefaults({ defaults, onChange, people, cards, disabled }: Props) {
  return (
    <section
      aria-labelledby="bulk-defaults-title"
      className="flex flex-wrap items-end gap-x-4 gap-y-3 rounded-xl border border-border bg-card px-4 py-4 shadow-sm shadow-black/[0.04] sm:px-5 dark:shadow-none"
    >
      <h2 id="bulk-defaults-title" className="sr-only">
        Valores padrão
      </h2>
      <DefaultField label="Data" className="w-[9.5rem]">
        <DatePicker
          value={defaults.date}
          onChange={(date) => onChange({ date })}
          ariaLabel="Data padrão"
          disabled={disabled}
        />
      </DefaultField>
      <DefaultField label="Pagamento" htmlFor="bulk-default-payment" className="w-full sm:w-56">
        <PaymentSelect
          id="bulk-default-payment"
          value={defaults.payment}
          onChange={(payment) => onChange({ payment })}
          cards={cards}
          disabled={disabled}
        />
      </DefaultField>
      <DefaultField label="Pessoa" htmlFor="bulk-default-person" className="w-full sm:w-44">
        <PersonSelect
          id="bulk-default-person"
          value={defaults.personId}
          onChange={(personId) => onChange({ personId })}
          people={people}
          disabled={disabled}
        />
      </DefaultField>
      <p className="hidden pb-2 text-[13px] text-muted-foreground lg:block">
        Dica: Tab passa de campo em campo; Enter cria uma linha nova.
      </p>
    </section>
  );
}

function DefaultField({
  label,
  htmlFor,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
          {label}
        </label>
      ) : (
        <span className="text-xs font-medium text-muted-foreground" aria-hidden="true">
          {label}
        </span>
      )}
      {children}
    </div>
  );
}
