"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
};

/**
 * Side panel for forms: slides over the page from the right on desktop, takes the whole screen
 * on phones. Built on Base UI's Dialog, so focus stays inside while open and returns to the
 * control that opened it; Escape, the ✕ and the backdrop close it. Content scrolls; a form can
 * pin its actions with `SheetFooter`.
 */
export function Sheet({ open, onClose, title, children, className }: SheetProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop data-testid="sheet-backdrop" className="fixed inset-0 z-50 bg-black/45" />
        <Dialog.Popup
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col bg-background shadow-2xl outline-none sm:w-[460px] sm:max-w-full sm:border-l sm:border-border",
            className,
          )}
        >
          <div className="flex items-center gap-3 border-b border-border pb-4 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-[calc(1rem+env(safe-area-inset-top))] sm:px-6 sm:py-5">
            <Dialog.Title className="m-0 flex-1 text-lg font-semibold tracking-tight">
              {title}
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:w-9 sm:rounded-lg"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div className="flex flex-1 flex-col overflow-y-auto pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-5 [&:has([data-sheet-footer])]:pb-0">
            {children}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Classes shared by `SheetFooter` and `DialogFooter`: pinned to the bottom, clear of the home
 * indicator in the installed PWA, with tall full-width buttons on phones (prototype: 52px).
 */
export const STICKY_FOOTER_CLASSES =
  "sticky bottom-0 mt-auto flex flex-wrap items-center gap-2.5 border-t border-border bg-card pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-16px_rgb(0_0_0/0.18)] max-sm:[&_button]:h-12 max-sm:[&_button]:rounded-xl max-sm:[&_button]:text-[15px] sm:pb-4";

/** Actions pinned to the bottom of a Sheet while its content scrolls. */
export function SheetFooter({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-sheet-footer
      className={cn(
        STICKY_FOOTER_CLASSES,
        "-ml-[max(1.25rem,env(safe-area-inset-left))] -mr-[max(1.25rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] sm:-mx-6 sm:px-6",
      )}
    >
      {children}
    </div>
  );
}
