"use client";

import { Check, PlusCircle } from "lucide-react";
import * as React from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useComboboxPopup } from "@/components/ui/use-combobox-popup";
import { cn } from "@/lib/utils";

export type FacetOption = { value: string; label: string; count?: number };

type Props = {
  title: string;
  options: FacetOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  className?: string;
};

function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function SelectionSummary({ options, selected }: { options: FacetOption[]; selected: string[] }) {
  if (selected.length === 0) return null;
  const chip = "rounded-sm bg-accent px-1.5 py-px text-xs font-medium text-accent-foreground";
  return (
    <>
      <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
      {selected.length > 2 ? (
        <span className={chip}>{selected.length} selecionados</span>
      ) : (
        options
          .filter((o) => selected.includes(o.value))
          .map((o) => (
            <span key={o.value} className={chip}>
              {o.label}
            </span>
          ))
      )}
    </>
  );
}

/**
 * Multi-select filter in the shadcn/ui "faceted filter" pattern: a dashed "+ Title" button that
 * opens a searchable list with a checkbox and a count per option. The popup stays open so several
 * values can be picked; "Limpar filtro" empties the selection.
 */
export function FacetedFilter({ title, options, selected, onChange, className }: Props) {
  const [open, setOpen] = React.useState(false);
  const { searchRef, listReady, initialFocus } = useComboboxPopup(open);

  function toggle(value: string) {
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        className={cn(
          "inline-flex h-[34px] items-center gap-1 rounded-lg border border-dashed border-border px-3 text-[13px] transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          selected.length > 0 && "border-solid border-primary",
          className,
        )}
      >
        <PlusCircle className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        {title}
        <SelectionSummary options={options} selected={selected} />
      </PopoverTrigger>
      <PopoverContent className="w-60 p-0" align="start" initialFocus={initialFocus}>
        <Command>
          <CommandInput ref={searchRef} placeholder={title} />
          {listReady && (
            <CommandList>
              <CommandEmpty>Nada encontrado.</CommandEmpty>
              <CommandGroup>
                {options.map((option) => {
                  const checked = selected.includes(option.value);
                  return (
                    <CommandItem
                      key={option.value}
                      value={option.value}
                      keywords={[option.label, fold(option.label)]}
                      onSelect={() => toggle(option.value)}
                      data-checked={checked}
                      aria-label={checked ? `${option.label}, selecionado` : option.label}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid h-4 w-4 place-items-center rounded-sm border border-primary",
                          checked ? "bg-primary text-primary-foreground" : "opacity-50",
                        )}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <span className="flex-1 truncate">{option.label}</span>
                      {option.count !== undefined && (
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {option.count}
                        </span>
                      )}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
              {selected.length > 0 && (
                <>
                  <CommandSeparator />
                  <CommandGroup>
                    <CommandItem
                      value="__clear__"
                      onSelect={() => onChange([])}
                      className="justify-center"
                    >
                      Limpar filtro
                    </CommandItem>
                  </CommandGroup>
                </>
              )}
            </CommandList>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
