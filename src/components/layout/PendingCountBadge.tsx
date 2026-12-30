import { cn } from "@/lib/utils";

export const PENDING_HREF = "/pending-transactions";

/** Number of Shortcut purchases waiting for review, shown next to the nav link. */
export function PendingCountBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      role="status"
      aria-label={`${count} compras na caixa de entrada`}
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-warning-bg px-2 text-xs font-semibold tabular-nums text-warning",
        className,
      )}
    >
      {count}
    </span>
  );
}
