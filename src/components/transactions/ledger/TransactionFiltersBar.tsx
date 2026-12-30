"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { PENDING_HREF } from "@/components/layout/PendingCountBadge";
import { FacetedFilter, type FacetOption } from "@/components/ui/faceted-filter";
import { cn } from "@/lib/utils";
import type { LedgerFilters, LedgerOrigin, LedgerType } from "../ledgerRows";

type SetFilter = <K extends keyof LedgerFilters>(key: K, value: LedgerFilters[K]) => void;

export function SearchField({
  value,
  onChange,
  autoFocus,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-2.5 text-muted-foreground focus-within:ring-2 focus-within:ring-ring lg:h-[34px] lg:rounded-lg",
        className,
      )}
    >
      <Search className="h-[15px] w-[15px] shrink-0" aria-hidden="true" />
      <input
        type="search"
        // biome-ignore lint/a11y/noAutofocus: opened on purpose by the search button on phones.
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Buscar descrição, valor ou categoria"
        aria-label="Buscar"
        className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
      />
    </label>
  );
}

/** Desktop filter strip: month, search and one multi-select filter per facet. */
export function TransactionFiltersBar({
  monthNav,
  filters,
  setFilter,
  facets,
}: {
  monthNav: React.ReactNode;
  filters: LedgerFilters;
  setFilter: SetFilter;
  facets: {
    types: FacetOption[];
    origins: FacetOption[];
    categories: FacetOption[];
    /** Empty when the page already shows one person (the person switcher). */
    people: FacetOption[];
    payments: FacetOption[];
  };
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2.5">
      {monthNav}
      <SearchField
        value={filters.search}
        onChange={(v) => setFilter("search", v)}
        className="flex-[1_1_220px]"
      />
      <FacetedFilter
        title="Tipo"
        options={facets.types}
        selected={filters.types}
        onChange={(v) => setFilter("types", v as LedgerType[])}
      />
      <FacetedFilter
        title="Lançamento"
        options={facets.origins}
        selected={filters.origins}
        onChange={(v) => setFilter("origins", v as LedgerOrigin[])}
      />
      <FacetedFilter
        title="Categoria"
        options={facets.categories}
        selected={filters.categoryIds}
        onChange={(v) => setFilter("categoryIds", v)}
      />
      {facets.people.length > 0 && (
        <FacetedFilter
          title="Pessoa"
          options={facets.people}
          selected={filters.personIds}
          onChange={(v) => setFilter("personIds", v)}
        />
      )}
      <FacetedFilter
        title="Pagamento"
        options={facets.payments}
        selected={filters.payments}
        onChange={(v) => setFilter("payments", v)}
      />
    </div>
  );
}

const MOBILE_TYPES: { value: LedgerType; label: string }[] = [
  { value: "EXPENSE", label: "Despesas" },
  { value: "INCOME", label: "Receitas" },
];

const MOBILE_ORIGINS: { value: LedgerOrigin; label: string }[] = [
  { value: "recurring", label: "Recorrentes" },
  { value: "card", label: "Cartão" },
];

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        chipClass,
        active
          ? "border-primary bg-accent font-semibold text-accent-foreground"
          : "border-border bg-card",
      )}
    >
      {children}
    </button>
  );
}

function only<T>(selected: T[], value: T): boolean {
  return selected.length === 1 && selected[0] === value;
}

const chipClass =
  "inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-xl border px-3 text-sm transition-colors";

/**
 * Phone filter strip: quick chips for type and for entry kind (one of each at a time; tapping an
 * active chip clears it), plus a shortcut to purchases waiting for review. A mix picked on
 * desktop shows no chip of that group as active.
 */
export function MobileTypeChips({
  filters,
  setFilter,
  pendingCount,
}: {
  filters: Pick<LedgerFilters, "types" | "origins">;
  setFilter: SetFilter;
  pendingCount: number;
}) {
  const { types, origins } = filters;
  return (
    <div className="-mx-[18px] flex gap-2 overflow-x-auto px-[18px] [scrollbar-width:none]">
      <Chip
        active={types.length === 0 && origins.length === 0}
        onClick={() => {
          setFilter("types", []);
          setFilter("origins", []);
        }}
      >
        Todas
      </Chip>
      {MOBILE_TYPES.map((t) => (
        <Chip
          key={t.value}
          active={only(types, t.value)}
          onClick={() => setFilter("types", only(types, t.value) ? [] : [t.value])}
        >
          {t.label}
        </Chip>
      ))}
      {MOBILE_ORIGINS.map((o) => (
        <Chip
          key={o.value}
          active={only(origins, o.value)}
          onClick={() => setFilter("origins", only(origins, o.value) ? [] : [o.value])}
        >
          {o.label}
        </Chip>
      ))}
      {pendingCount > 0 && (
        <Link href={PENDING_HREF} className={cn(chipClass, "gap-1.5 border-border bg-card")}>
          Caixa de entrada
          <span className="rounded-full bg-warning-bg px-1.5 text-xs font-semibold tabular-nums text-warning">
            {pendingCount}
          </span>
        </Link>
      )}
    </div>
  );
}
