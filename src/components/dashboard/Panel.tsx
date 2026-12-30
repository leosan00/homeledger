import { cn } from "@/lib/utils";

/** Dashboard surface: flat card with a hairline border (DESIGN.md: flat by default). */
export function Panel({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & { children: React.ReactNode }) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-[18px] sm:rounded-xl sm:px-[22px] sm:py-5",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function PanelTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h2 className={cn("text-[15px] font-semibold tracking-tight sm:text-base", className)}>
      {children}
    </h2>
  );
}
