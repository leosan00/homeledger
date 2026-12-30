import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** Inset strip of mutually exclusive options (DESIGN.md: segmented controls sit on surface 2). */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: Props<T>) {
  return (
    <fieldset
      aria-label={label}
      className={cn(
        "m-0 flex min-w-0 gap-0.5 rounded-[10px] border border-border bg-surface-2 p-[3px]",
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-10 min-w-0 flex-1 truncate rounded-[7px] px-0.5 text-[12.5px] sm:px-2 sm:text-[13px] transition-colors sm:h-[34px]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "bg-card font-semibold text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </fieldset>
  );
}
