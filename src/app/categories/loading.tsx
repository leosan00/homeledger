import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];

export default function CategoriesLoading() {
  return (
    <div className="flex flex-col gap-3.5 lg:gap-5">
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-3.5 w-64 max-w-full" />
        </div>
        <Skeleton className="h-11 w-11 shrink-0 rounded-xl lg:hidden" />
        <Skeleton className="hidden h-9 w-48 rounded-lg lg:block" />
        <Skeleton className="hidden h-9 w-36 rounded-lg lg:block" />
      </div>
      <div className="flex items-center justify-between lg:hidden">
        <Skeleton className="h-11 w-11 rounded-xl" />
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-card lg:hidden">
        {ROWS.map((row) => (
          <div
            key={row}
            className="flex min-h-[60px] flex-col justify-center gap-2 border-b border-border px-3.5 py-3 last:border-0"
          >
            <div className="flex justify-between gap-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-20" />
            </div>
            <Skeleton className="h-3 w-40" />
          </div>
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-xl border border-border bg-card lg:block">
        <div className="flex gap-4 border-b border-border px-3.5 py-2.5">
          <Skeleton className="h-3 flex-[2]" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 flex-[1.5]" />
        </div>
        {ROWS.map((row) => (
          <div
            key={row}
            className="flex items-center gap-4 border-b border-border px-3.5 py-3 last:border-0"
          >
            <Skeleton className="h-4 flex-[2]" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-1.5 flex-[1.5] rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
