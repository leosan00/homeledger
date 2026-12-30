"use client";

import { Activity, Ellipsis, Inbox, List, Plus, X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import type { Person } from "@/hooks/useGlobalPerson";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { cn } from "@/lib/utils";
import { isActivePath, NAV_GROUPS, NEW_TRANSACTION_HREF } from "./navigation";
import { PENDING_HREF } from "./PendingCountBadge";
import { PersonSwitcher } from "./PersonSwitcher";
import { BrandMark, PrivacyToggle, ThemeToggle } from "./ShellControls";

/** Sections that get their own tab; everything else lives under "Mais". */
const TAB_HREFS = ["/dashboard", "/transactions", PENDING_HREF];

type TopBarProps = {
  people: Person[];
  personId: string;
  onPersonChange: (id: string) => void;
};

/** Phone/tablet header (below lg): brand, whose data is shown, privacy. */
export function MobileTopBar({ people, personId, onPersonChange }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background/95 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pb-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))] backdrop-blur lg:hidden">
      <Link href="/dashboard" aria-label="HomeLedger, visão geral" className="shrink-0">
        <BrandMark />
      </Link>
      <PersonSwitcher
        people={people}
        value={personId}
        onChange={onPersonChange}
        className="min-w-0 flex-1"
      />
      <PrivacyToggle className="h-11 w-11 shrink-0" />
    </header>
  );
}

type TabBarProps = {
  pathname: string;
  pendingCount: number;
  moreOpen: boolean;
  onToggleMore: () => void;
};

const TAB_CLASS =
  "relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[22px] text-[11px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Phone/tablet bottom tabs (below lg). */
export function MobileTabBar({ pathname, pendingCount, moreOpen, onToggleMore }: TabBarProps) {
  const tab = (href: string) => {
    const active = !moreOpen && isActivePath(pathname, href);
    return {
      "aria-current": active ? ("page" as const) : undefined,
      className: cn(
        TAB_CLASS,
        active ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground",
      ),
    };
  };
  const moreActive = moreOpen || !TAB_HREFS.some((h) => isActivePath(pathname, h));

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 mx-auto flex h-16 max-w-md items-stretch rounded-[28px] border border-border/60 bg-card/80 px-1.5 py-1.5 shadow-lg backdrop-blur-xl lg:hidden"
    >
      <Link href="/dashboard" {...tab("/dashboard")}>
        <Activity className="h-[22px] w-[22px]" aria-hidden="true" />
        Início
      </Link>
      <Link href="/transactions" {...tab("/transactions")}>
        <List className="h-[22px] w-[22px]" aria-hidden="true" />
        Transações
      </Link>
      <Link
        href={NEW_TRANSACTION_HREF}
        aria-label="Nova transação"
        className="flex flex-1 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
          <Plus className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
        </span>
      </Link>
      <Link href={PENDING_HREF} {...tab(PENDING_HREF)}>
        <Inbox className="h-[22px] w-[22px]" aria-hidden="true" />
        <span aria-hidden="true">Entrada</span>
        <span className="sr-only">Caixa de entrada</span>
        {pendingCount > 0 && (
          <span
            role="status"
            aria-label={`${pendingCount} compras na caixa de entrada`}
            className="absolute left-[54%] top-0.5 rounded-full bg-warning px-1.5 text-[10px] font-bold tabular-nums text-background"
          >
            {pendingCount}
          </span>
        )}
      </Link>
      <button
        type="button"
        onClick={onToggleMore}
        aria-expanded={moreOpen}
        aria-controls="mobile-more-sheet"
        className={cn(
          TAB_CLASS,
          moreActive ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground",
        )}
      >
        <Ellipsis className="h-[22px] w-[22px]" aria-hidden="true" />
        Mais
      </button>
    </nav>
  );
}

type MoreSheetProps = { open: boolean; pathname: string; onClose: () => void };

/** Bottom sheet with the sections that have no tab, plus the theme switch. */
export function MoreSheet({ open, pathname, onClose }: MoreSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const unlock = lockBodyScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
    };
  }, [open, onClose]);

  if (!open) return null;
  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => !TAB_HREFS.includes(i.href)),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="fixed inset-0 z-30 lg:hidden">
      <button
        type="button"
        aria-label="Fechar menu"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <div
        id="mobile-more-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Mais seções"
        className="absolute inset-x-0 bottom-0 flex max-h-[80vh] flex-col gap-4 overflow-y-auto rounded-t-2xl border-t border-border bg-card pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 animate-fade-in"
      >
        <div className="flex items-center justify-between">
          <span className="text-[15px] font-semibold">Mais</span>
          <div className="flex items-center gap-1">
            <ThemeToggle className="h-11 w-11" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar menu"
              className="grid h-11 w-11 place-items-center rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        {groups.map((group) => (
          <div key={group.label} className="flex flex-col gap-0.5">
            <span className="px-1 pb-1 text-xs font-medium text-muted-foreground">
              {group.label}
            </span>
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = isActivePath(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center gap-3 rounded-lg px-2 text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "bg-accent font-semibold text-accent-foreground" : "hover:bg-muted",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
