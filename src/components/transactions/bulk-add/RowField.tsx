import { cn } from "@/lib/utils";

/**
 * A field in a bulk-add row. From `lg` the column headers name it; below that rows stack, so the
 * label shows above the control (a filled "Valor total" and "Valor da parcela" look alike).
 */
export function RowField({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-xs font-medium text-muted-foreground lg:hidden" aria-hidden="true">
        {label}
      </span>
      {children}
    </div>
  );
}

/** Column titles for the `lg` grid; `template` is the same `lg:grid-cols-[...]` the rows use. */
export function ColumnHeaders({
  template,
  labels,
  rightAligned = [],
}: {
  template: string;
  labels: string[];
  /** Labels of numeric columns, aligned with the figures under them. */
  rightAligned?: string[];
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "hidden gap-x-1.5 border-b border-border px-3 py-2 text-xs font-medium text-muted-foreground lg:grid",
        template,
      )}
    >
      {labels.map((label) => (
        <span key={label || "actions"} className={cn(rightAligned.includes(label) && "text-right")}>
          {label}
        </span>
      ))}
    </div>
  );
}
