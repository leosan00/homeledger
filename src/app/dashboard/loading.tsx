import { Skeleton } from "@/components/ui/skeleton";

const SUMMARY_ROWS = ["income", "expenses", "balance", "average", "highest", "rate"];
const BARS = [52, 60, 48, 66, 58, 72, 55, 63, 70, 61, 76, 68];
const CATEGORY_ROWS = ["a", "b", "c", "d", "e"];

function PanelSkeleton({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div
      className={`flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-[18px] sm:rounded-xl sm:px-[22px] sm:py-5 ${className}`}
    >
      {children}
    </div>
  );
}

function BarsSkeleton() {
  return (
    <div className="flex h-[150px] items-end gap-[3px] border-b border-border sm:h-[180px] sm:gap-1.5">
      {BARS.map((h, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static decorative placeholder
        <Skeleton key={i} className="flex-1 rounded-b-none" style={{ height: `${h}%` }} />
      ))}
    </div>
  );
}

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-5 sm:gap-7" aria-busy="true">
      <span className="sr-only" role="status">
        Carregando visão geral
      </span>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-9 w-32" />
      </div>

      <div className="flex flex-wrap items-stretch gap-4 sm:gap-5">
        <PanelSkeleton className="flex-[2_1_300px]">
          <Skeleton className="h-5 w-32" />
          {SUMMARY_ROWS.map((row) => (
            <div key={row} className="flex justify-between gap-4">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </PanelSkeleton>
        <PanelSkeleton className="flex-[3_1_520px]">
          <Skeleton className="h-5 w-28" />
          <div className="flex gap-8">
            <Skeleton className="h-8 w-36" />
            <Skeleton className="h-8 w-24" />
          </div>
          <BarsSkeleton />
        </PanelSkeleton>
      </div>

      <PanelSkeleton className="gap-[22px]">
        <div className="flex items-center gap-3">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-[92px] w-full rounded-xl" />
        <BarsSkeleton />
        <div className="flex flex-col gap-3.5">
          {CATEGORY_ROWS.map((row) => (
            <div key={row} className="flex flex-col gap-1.5">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-1.5 w-full" />
            </div>
          ))}
        </div>
      </PanelSkeleton>
    </div>
  );
}
