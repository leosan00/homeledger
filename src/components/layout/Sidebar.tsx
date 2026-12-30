"use client";

import { PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import Link from "next/link";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import type { Person } from "@/hooks/useGlobalPerson";
import { cn } from "@/lib/utils";
import { isActivePath, NAV_GROUPS } from "./navigation";
import { PENDING_HREF, PendingCountBadge } from "./PendingCountBadge";
import { PersonSwitcher } from "./PersonSwitcher";
import { BrandMark, PrivacyToggle, ThemeToggle } from "./ShellControls";

type Props = {
  pathname: string;
  pendingCount: number;
  people: Person[];
  personId: string;
  onPersonChange: (id: string) => void;
  onOpenSearch: () => void;
  /** Icons only: labels stay as accessible names and hover titles. */
  collapsed: boolean;
  onToggleCollapsed: () => void;
};

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const SEARCH_LABEL = "Buscar ou ir para…";

/** Desktop navigation rail (lg and up), full width or collapsed to icons. */
export function Sidebar({
  pathname,
  pendingCount,
  people,
  personId,
  onPersonChange,
  onOpenSearch,
  collapsed,
  onToggleCollapsed,
}: Props) {
  return (
    <aside
      id="app-sidebar"
      data-collapsed={collapsed || undefined}
      className={cn(
        // Children keep their size on short screens; the rail scrolls instead of squashing them.
        "sticky top-0 hidden h-screen shrink-0 flex-col overflow-y-auto overflow-x-hidden border-r border-border bg-surface-2 py-5 transition-[width] duration-200 motion-reduce:transition-none lg:flex [&>*]:shrink-0",
        collapsed ? "w-[68px] gap-4 px-2.5" : "w-64 gap-5 px-3.5",
      )}
    >
      <Link
        href="/dashboard"
        aria-label={collapsed ? "HomeLedger" : undefined}
        className={cn(
          "flex items-center gap-2.5 rounded-lg py-1",
          collapsed ? "justify-center" : "px-2",
          FOCUS,
        )}
      >
        <BrandMark />
        {!collapsed && <span className="text-[15px] font-semibold tracking-tight">HomeLedger</span>}
      </Link>

      <SearchButton collapsed={collapsed} onOpenSearch={onOpenSearch} />

      {collapsed ? (
        <CompactPersonSwitcher people={people} value={personId} onChange={onPersonChange} />
      ) : (
        <PersonSwitcher people={people} value={personId} onChange={onPersonChange} />
      )}

      <SidebarNav pathname={pathname} pendingCount={pendingCount} collapsed={collapsed} />

      <div
        className={cn(
          "mt-auto flex items-center gap-1.5 border-t border-border pt-3.5",
          collapsed && "flex-col",
        )}
      >
        <CollapseButton collapsed={collapsed} onToggle={onToggleCollapsed} />
        {!collapsed && <span className="flex-1" />}
        <PrivacyToggle />
        <ThemeToggle />
      </div>
    </aside>
  );
}

function SearchButton({
  collapsed,
  onOpenSearch,
}: {
  collapsed: boolean;
  onOpenSearch: () => void;
}) {
  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onOpenSearch}
        aria-label={SEARCH_LABEL}
        title={`${SEARCH_LABEL} (⌘K)`}
        className={cn(
          "mx-auto grid h-9 w-9 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:text-foreground",
          FOCUS,
        )}
      >
        <Search className="h-[15px] w-[15px]" aria-hidden="true" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpenSearch}
      className={cn(
        "flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-2.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground",
        FOCUS,
      )}
    >
      <Search className="h-[15px] w-[15px]" aria-hidden="true" />
      <span className="flex-1 text-left">{SEARCH_LABEL}</span>
      <kbd className="rounded border border-border px-1.5 font-mono text-[11px]">⌘K</kbd>
    </button>
  );
}

function initials(name: string): string {
  return name.slice(0, 2);
}

/** Collapsed rail: the current view as a small tile that opens a menu of the others. */
function CompactPersonSwitcher({
  people,
  value,
  onChange,
}: {
  people: Person[];
  value: string;
  onChange: (id: string) => void;
}) {
  const options = [{ id: "", name: "Casa" }, ...people];
  const current = options.find((o) => o.id === value) ?? options[0];
  return (
    <DropdownMenu
      align="left"
      className="mx-auto"
      trigger={
        <button
          type="button"
          aria-label={`Visualizar como: ${current.name}`}
          title={`Visualizar como: ${current.name}`}
          className={cn(
            "grid h-9 w-9 place-items-center rounded-[10px] border border-border bg-card text-[13px] font-semibold",
            FOCUS,
          )}
        >
          {initials(current.name)}
        </button>
      }
      items={options.map((o) => ({
        label: o.id === value ? `✓ ${o.name}` : o.name,
        onClick: () => onChange(o.id),
      }))}
    />
  );
}

function SidebarNav({
  pathname,
  pendingCount,
  collapsed,
}: {
  pathname: string;
  pendingCount: number;
  collapsed: boolean;
}) {
  return (
    <nav aria-label="Principal" className="flex flex-col gap-4 text-sm">
      {NAV_GROUPS.map((group, i) => (
        <div
          key={group.label ?? "home"}
          className={cn(
            "flex flex-col gap-0.5",
            collapsed && i > 0 && "border-t border-border pt-3",
          )}
        >
          {group.label && !collapsed && (
            <span className="px-2.5 pb-1 text-xs font-medium text-muted-foreground">
              {group.label}
            </span>
          )}
          {group.items.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              active={isActivePath(pathname, item.href)}
              pendingCount={item.href === PENDING_HREF ? pendingCount : 0}
              collapsed={collapsed}
            />
          ))}
        </div>
      ))}
    </nav>
  );
}

function NavLink({
  item: { href, label, icon: Icon },
  active,
  pendingCount,
  collapsed,
}: {
  item: (typeof NAV_GROUPS)[number]["items"][number];
  active: boolean;
  pendingCount: number;
  collapsed: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={cn(
        "relative flex h-[34px] items-center gap-2.5 rounded-lg transition-colors",
        collapsed ? "justify-center px-0" : "px-2.5",
        active ? "bg-accent font-semibold text-accent-foreground" : "text-foreground hover:bg-card",
        FOCUS,
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className={collapsed ? "sr-only" : "flex-1"}>{label}</span>
      <PendingCountBadge
        count={pendingCount}
        className={collapsed ? "absolute right-1 top-0.5 h-4 min-w-4 px-1 text-[10px]" : undefined}
      />
    </Link>
  );
}

function CollapseButton({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const label = collapsed ? "Expandir menu" : "Recolher menu";
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label}
      aria-expanded={!collapsed}
      aria-controls="app-sidebar"
      title={`${label} (⌘B)`}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-foreground",
        FOCUS,
      )}
    >
      <Icon className="h-[17px] w-[17px]" aria-hidden="true" />
    </button>
  );
}
