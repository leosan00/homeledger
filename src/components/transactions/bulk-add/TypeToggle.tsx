import { cn } from "@/lib/utils";
import type { BulkRowType } from "./types";

const OPTIONS: { value: BulkRowType; label: string; sign: string }[] = [
  { value: "expense", label: "Despesa", sign: "−" },
  { value: "income", label: "Receita", sign: "+" },
];

type Props = {
  value: BulkRowType;
  onChange: (value: BulkRowType) => void;
  disabled?: boolean;
};

/** Despesa / Receita as a two-way switch: signs in the table, words where rows stack. */
export function TypeToggle({ value, onChange, disabled }: Props) {
  return (
    <fieldset
      aria-label="Tipo"
      disabled={disabled}
      className="m-0 flex h-9 min-w-0 gap-0.5 rounded-md border border-border bg-surface-2 p-[3px] disabled:opacity-50"
    >
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            aria-label={option.label}
            title={option.label}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-w-0 flex-1 rounded-[4px] px-1 text-[13px] transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "bg-card font-semibold text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className="lg:hidden">{option.label}</span>
            <span className="hidden text-base leading-none lg:inline" aria-hidden="true">
              {option.sign}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
