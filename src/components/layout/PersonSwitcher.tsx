"use client";

import type { Person } from "@/hooks/useGlobalPerson";
import { cn } from "@/lib/utils";

type Props = {
  people: Person[];
  value: string;
  onChange: (personId: string) => void;
  className?: string;
};

/** Up to this many people fit as segments; more fall back to a select. */
const MAX_SEGMENTS = 4;

/** Chooses whose data the app shows: the whole household ("Casa") or one person. */
export function PersonSwitcher({ people, value, onChange, className }: Props) {
  const options = [{ id: "", name: "Casa" }, ...people];

  if (people.length > MAX_SEGMENTS) {
    return (
      <select
        aria-label="Visualizar como"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-9 rounded-lg border border-border bg-card px-2 text-sm text-foreground",
          className,
        )}
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    );
  }

  return (
    <fieldset
      className={cn(
        // min-w-0: a fieldset otherwise refuses to shrink below its buttons and overflows.
        "flex min-w-0 gap-0.5 rounded-[10px] border border-border bg-surface-2 p-[3px]",
        className,
      )}
    >
      <legend className="sr-only">Visualizar como</legend>
      {options.map((o) => {
        const selected = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(o.id)}
            className={cn(
              "h-8 min-w-0 flex-1 truncate rounded-[7px] px-2 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "bg-card font-semibold text-foreground shadow-sm shadow-black/10"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.name}
          </button>
        );
      })}
    </fieldset>
  );
}
