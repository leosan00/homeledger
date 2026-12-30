"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { SheetFooter } from "@/components/ui/sheet";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
};

/**
 * Small modal: centred card on desktop, a bottom sheet on phones that stays clear of the home
 * indicator in the installed PWA. Header and body padding match `Sheet`, so a form can pin its
 * actions with `DialogFooter` (the same footer as `SheetFooter`).
 */
export function Dialog({ open, onClose, title, children, className }: DialogProps) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    return lockBodyScroll();
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div aria-hidden="true" className="absolute inset-0 bg-black/45" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl animate-fade-in sm:rounded-2xl",
          className,
        )}
      >
        {title && (
          <div className="flex items-center gap-3 border-b border-border px-5 py-4 sm:px-6">
            <h2 className="m-0 flex-1 text-lg font-semibold tracking-tight">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:w-9 sm:rounded-lg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="flex flex-1 flex-col overflow-y-auto px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-5 [&:has([data-sheet-footer])]:pb-0">
          {children}
        </div>
      </div>
    </div>
  );
}

/** Actions pinned to the bottom of a Dialog while its content scrolls. */
export const DialogFooter = SheetFooter;
