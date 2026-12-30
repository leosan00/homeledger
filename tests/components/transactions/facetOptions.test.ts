import { buildFacetOptions } from "@/components/transactions/ledger/facetOptions";
import { toLedgerRows } from "@/components/transactions/ledgerRows";
import type { Transaction } from "@/components/transactions/types";

const tx = (over: Partial<Transaction>): Transaction => ({
  id: "t",
  personId: "p1",
  type: "EXPENSE",
  amount: 10,
  date: "2026-12-01",
  description: "x",
  paymentMethod: "PIX",
  categoryId: "market",
  ...over,
});

const rows = toLedgerRows({
  transactions: [
    tx({ id: "a" }),
    tx({ id: "b", personId: "p2", paymentMethod: "BOLETO" }),
    tx({ id: "c", type: "INCOME", categoryId: null }),
  ],
  installments: [],
  categories: [
    { id: "food", name: "Alimentação", parentId: null },
    { id: "market", name: "Mercado", parentId: "food" },
  ],
  creditCards: [],
});
const people = [
  { id: "p1", name: "Ana" },
  { id: "p2", name: "Felipe" },
  { id: "p3", name: "Leo" },
];

describe("buildFacetOptions", () => {
  it("offers only the types present, with counts", () => {
    expect(buildFacetOptions(rows, people, "").types).toEqual([
      { value: "EXPENSE", label: "Despesas", count: 2 },
      { value: "INCOME", label: "Receitas", count: 1 },
    ]);
  });

  it("offers parent categories, payments and people with counts", () => {
    const facets = buildFacetOptions(rows, people, "");
    expect(facets.categories).toEqual([{ value: "food", label: "Alimentação", count: 2 }]);
    expect(facets.payments).toEqual([
      { value: "PIX", label: "PIX", count: 2 },
      { value: "Boleto", label: "Boleto", count: 1 },
    ]);
    expect(facets.people).toEqual([
      { value: "p1", label: "Ana", count: 2 },
      { value: "p2", label: "Felipe", count: 1 },
    ]);
  });

  it("offers the origins present, with counts", () => {
    const mixed = toLedgerRows({
      transactions: [tx({ id: "a" }), tx({ id: "b", isRecurring: true }), tx({ id: "c" })],
      installments: [],
      categories: [],
      creditCards: [],
    });
    expect(buildFacetOptions(mixed, people, "").origins).toEqual([
      { value: "single", label: "Comum", count: 2 },
      { value: "recurring", label: "Recorrente", count: 1 },
    ]);
  });

  it("drops the person facet when the page already shows one person", () => {
    expect(buildFacetOptions(rows, people, "p1").people).toEqual([]);
  });
});
