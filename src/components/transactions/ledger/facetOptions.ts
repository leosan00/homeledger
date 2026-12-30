import type { FacetOption } from "@/components/ui/faceted-filter";
import { facetCounts, type LedgerRow } from "../ledgerRows";

const TYPE_LABELS: Record<string, string> = {
  EXPENSE: "Despesas",
  INCOME: "Receitas",
  INVESTMENT: "Investimentos",
};

const ORIGIN_LABELS: Record<string, string> = {
  single: "Comum",
  recurring: "Recorrente",
  card: "Cartão",
};

type Person = { id: string; name: string };

function withCounts(
  counts: Map<string, number>,
  label: (value: string) => string | undefined,
): FacetOption[] {
  const options: FacetOption[] = [];
  counts.forEach((count, value) => {
    const text = label(value);
    if (text) options.push({ value, label: text, count });
  });
  return options;
}

/**
 * Options for each filter of the Transações list: only values that occur this month, each with
 * how many rows carry it. The person filter is empty when the page already shows one person.
 */
export function buildFacetOptions(rows: LedgerRow[], people: Person[], currentPersonId: string) {
  const categoryLabels = new Map(rows.map((r) => [r.categoryParentId, r.categoryLabel]));
  const personNames = new Map(people.map((p) => [p.id, p.name]));
  return {
    types: withCounts(facetCounts(rows, "type"), (v) => TYPE_LABELS[v]),
    origins: withCounts(facetCounts(rows, "origin"), (v) => ORIGIN_LABELS[v]),
    categories: withCounts(facetCounts(rows, "categoryParentId"), (v) => {
      return categoryLabels.get(v) ?? undefined;
    }),
    people: currentPersonId
      ? []
      : withCounts(facetCounts(rows, "personId"), (v) => personNames.get(v)),
    payments: withCounts(facetCounts(rows, "payment"), (v) => v),
  };
}
