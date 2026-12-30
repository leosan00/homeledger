"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { PENDING_HREF } from "@/components/layout/PendingCountBadge";
import { usePendingCount } from "@/hooks/usePendingCount";

/** Shown only while captured purchases wait for a person to confirm them. */
export function PendingReviewBanner() {
  const count = usePendingCount("dashboard");
  if (count <= 0) return null;

  const noun = count === 1 ? "compra aguarda" : "compras aguardam";
  return (
    <Link
      href={PENDING_HREF}
      className="flex min-h-12 items-center gap-3 rounded-xl bg-warning-bg px-3.5 py-2.5 text-sm text-warning transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:rounded-[10px] sm:px-4 sm:py-3"
    >
      <CircleAlert className="hidden h-[18px] w-[18px] shrink-0 sm:block" aria-hidden="true" />
      <span className="flex-1">
        <strong className="font-semibold">
          {count} {noun}
        </strong>{" "}
        revisão antes de entrar nos relatórios.
      </span>
      <span className="shrink-0 font-semibold">Abrir caixa de entrada →</span>
    </Link>
  );
}
