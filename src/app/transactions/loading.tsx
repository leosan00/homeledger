import { Skeleton } from "@/components/ui/skeleton";

const ROWS = ["a", "b", "c", "d", "e", "f", "g", "h"];
const CHIPS = ["a", "b", "c", "d"];

function DesktopSkeleton() {
  return (
    <div className="hidden flex-col gap-5 lg:flex">
      <div className="flex items-center gap-4">
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-3.5 w-80" />
        </div>
        <Skeleton className="h-9 w-28 rounded-lg" />
        <Skeleton className="h-9 w-44 rounded-lg" />
      </div>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card p-2.5">
        <Skeleton className="h-[34px] w-48 rounded-lg" />
        <Skeleton className="h-[34px] flex-1 rounded-lg" />
        {CHIPS.map((c) => (
          <Skeleton key={c} className="h-[34px] w-24 rounded-lg" />
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card">
        <div className="flex justify-between px-3.5 pb-3 pt-3.5">
          <Skeleton className="h-3.5 w-64" />
          <Skeleton className="h-3.5 w-28" />
        </div>
        {ROWS.map((r) => (
          <div key={r} className="flex items-center gap-4 border-t border-border px-3.5 py-3">
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

function MobileSkeleton() {
  return (
    <div className="flex flex-col gap-3.5 lg:hidden">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>
      <div className="flex items-center gap-2">
        <Skeleton className="h-11 w-11 rounded-xl" />
        <Skeleton className="mx-auto h-9 w-36" />
        <Skeleton className="h-11 w-11 rounded-xl" />
      </div>
      <Skeleton className="h-[72px] w-full rounded-2xl" />
      <div className="flex gap-2">
        {CHIPS.slice(0, 3).map((c) => (
          <Skeleton key={c} className="h-11 w-24 rounded-xl" />
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {ROWS.slice(0, 6).map((r) => (
          <div
            key={r}
            className="flex items-center gap-3 border-t border-border px-3.5 py-3 first:border-t-0"
          >
            <Skeleton className="h-9 w-9 rounded-[10px]" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44" />
            </div>
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TransactionsLoading() {
  return (
    <>
      <DesktopSkeleton />
      <MobileSkeleton />
    </>
  );
}
