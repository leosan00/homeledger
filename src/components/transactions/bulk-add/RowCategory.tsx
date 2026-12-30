import { ChevronsUpDown } from "lucide-react";
import { CategoryCombobox } from "@/components/ui/category-combobox";
import { getFullPath } from "@/lib/categoryUtils";
import { cn } from "@/lib/utils";
import type { Category } from "../types";

type Props = {
  categories: Category[];
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
};

/**
 * A row's category, subcategory first: in a narrow column the group is what gets cut, not the name
 * that tells entries apart. The full path stays in the tooltip.
 */
export function RowCategory({ categories, value, onChange, disabled }: Props) {
  const selected = categories.find((c) => c.id === value);
  const group = selected?.parentId ? getFullPath(selected.parentId, categories) : "";

  return (
    <CategoryCombobox
      categories={categories}
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={cn(
        "flex h-9 w-full min-w-0 items-center justify-between rounded-md border border-input bg-transparent px-3 py-1 text-left text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        !selected && "text-muted-foreground",
      )}
      trigger={
        <>
          <span className="truncate" title={selected && getFullPath(selected.id, categories)}>
            {selected?.name ?? "Selecione a categoria"}
            {group && <span className="text-muted-foreground"> · {group}</span>}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </>
      }
    />
  );
}
