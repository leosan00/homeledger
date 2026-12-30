import {
  describeDetail,
  EMPTY_LEDGER_FILTERS,
  facetCounts,
  filterLedgerRows,
  ledgerTotals,
  shortDate,
  sortLedgerRows,
  toLedgerRows,
} from "@/components/transactions/ledgerRows";
import type { Installment, Transaction } from "@/components/transactions/types";

const categories = [
  { id: "food", name: "Alimentação", parentId: null },
  { id: "market", name: "Mercado", parentId: "food" },
  { id: "home", name: "Casa", parentId: null },
];
const creditCards = [{ id: "nu", name: "Nubank" }];

const tx = (over: Partial<Transaction>): Transaction => ({
  id: "t1",
  personId: "p1",
  type: "EXPENSE",
  amount: 100,
  date: "2026-12-10T00:00:00.000Z",
  description: "Padaria",
  paymentMethod: "PIX",
  categoryId: "market",
  ...over,
});

const inst = (over: Partial<Installment> = {}): Installment => ({
  id: "i1",
  installmentNumber: 3,
  amount: 499,
  dueYear: 2026,
  dueMonth: 12,
  isPaid: false,
  personId: "p2",
  categoryId: "home",
  purchaseDescription: "Geladeira",
  purchaseDate: "2026-10-18T00:00:00.000Z",
  numberOfInstallments: 10,
  creditCardId: "nu",
  purchaseTotalAmount: 4990,
  ...over,
});

function rows(transactions: Transaction[], installments: Installment[] = []) {
  return toLedgerRows({ transactions, installments, categories, creditCards });
}

describe("toLedgerRows", () => {
  it("normalizes a transaction", () => {
    const [row] = rows([tx({})]);
    expect(row).toMatchObject({
      key: "transaction:t1",
      kind: "transaction",
      type: "EXPENSE",
      description: "Padaria",
      categoryLabel: "Alimentação",
      categoryId: "market",
      personId: "p1",
      payment: "PIX",
      amount: 100,
      detail: null,
    });
  });

  it("marks recurring transactions", () => {
    const [row] = rows([tx({ isRecurring: true })]);
    expect(row.detail).toEqual({ kind: "recurring" });
  });

  it("normalizes an installment as a card expense with its purchase details", () => {
    const [row] = rows([], [inst()]);
    expect(row).toMatchObject({
      key: "installment:i1",
      kind: "installment",
      type: "EXPENSE",
      description: "Geladeira",
      categoryLabel: "Casa",
      personId: "p2",
      payment: "Nubank",
      amount: 499,
      detail: { kind: "installment", number: 3, of: 10, total: 4990 },
    });
    expect(row.dateIso).toBe("2026-10-18");
  });

  it("falls back when an installment lacks description, card or category", () => {
    const [row] = rows(
      [],
      [inst({ purchaseDescription: undefined, creditCardId: null, categoryId: null })],
    );
    expect(row.description).toBe("Sem descrição");
    expect(row.payment).toBe("Cartão");
    expect(row.categoryLabel).toBeNull();
  });

  it("tells card, recurring and one-off entries apart", () => {
    const origins = rows(
      [
        tx({ id: "a" }),
        tx({ id: "b", isRecurring: true }),
        tx({ id: "c", paymentMethod: "CREDIT_CARD" }),
      ],
      [inst()],
    ).map((r) => r.origin);
    expect(origins).toEqual(["single", "recurring", "card", "card"]);
  });

  it("uses the absolute amount", () => {
    const [row] = rows([tx({ amount: -50 })]);
    expect(row.amount).toBe(50);
  });
});

describe("filterLedgerRows", () => {
  const all = rows(
    [
      tx({ id: "a", description: "Padaria", amount: 128.5 }),
      tx({ id: "b", type: "INCOME", description: "Salário", categoryId: null, amount: 9800 }),
      tx({ id: "c", type: "INVESTMENT", description: "Tesouro", categoryId: null }),
    ],
    [inst()],
  );
  const ids = (filters: Partial<typeof EMPTY_LEDGER_FILTERS>) =>
    filterLedgerRows(all, { ...EMPTY_LEDGER_FILTERS, ...filters }).map((r) => r.key);

  it("returns everything with empty filters", () => {
    expect(ids({})).toHaveLength(4);
  });

  it("filters expenses including card installments", () => {
    expect(ids({ types: ["EXPENSE"] })).toEqual(["transaction:a", "installment:i1"]);
  });

  it("matches any of several selected values", () => {
    expect(ids({ types: ["INCOME", "INVESTMENT"] })).toEqual(["transaction:b", "transaction:c"]);
    expect(ids({ categoryIds: ["food", "home"] })).toEqual(["transaction:a", "installment:i1"]);
  });

  it("filters by parent category", () => {
    expect(ids({ categoryIds: ["food"] })).toEqual(["transaction:a"]);
  });

  it("filters by person", () => {
    expect(ids({ personIds: ["p2"] })).toEqual(["installment:i1"]);
  });

  it("filters by payment label", () => {
    expect(ids({ payments: ["Nubank"] })).toEqual(["installment:i1"]);
  });

  it("combines different filters with AND", () => {
    expect(ids({ types: ["EXPENSE"], payments: ["PIX"] })).toEqual(["transaction:a"]);
    expect(ids({ types: ["INCOME"], payments: ["Nubank"] })).toEqual([]);
  });

  it("filters by origin, with any of several origins", () => {
    expect(ids({ origins: ["card"] })).toEqual(["installment:i1"]);
    expect(ids({ origins: ["card", "single"] })).toHaveLength(4);
    expect(ids({ origins: ["single"], types: ["INCOME"] })).toEqual(["transaction:b"]);
    expect(ids({ origins: ["recurring"] })).toEqual([]);
  });

  it("searches description and category, ignoring case and accents", () => {
    expect(ids({ search: "salario" })).toEqual(["transaction:b"]);
    expect(ids({ search: "alimenta" })).toEqual(["transaction:a"]);
  });

  it("searches by amount", () => {
    expect(ids({ search: "128,5" })).toEqual(["transaction:a"]);
    expect(ids({ search: "9.800" })).toEqual(["transaction:b"]);
  });
});

describe("sortLedgerRows", () => {
  const all = rows([
    tx({ id: "old", date: "2026-12-01T00:00:00.000Z", amount: 300 }),
    tx({ id: "new", date: "2026-12-20T00:00:00.000Z", amount: 10 }),
    tx({ id: "mid", date: "2026-12-10T00:00:00.000Z", amount: -500 }),
  ]);
  const keys = (key: "date" | "amount", dir: "asc" | "desc") =>
    sortLedgerRows(all, key, dir).map((r) => r.key.split(":")[1]);

  it("sorts by date, newest first", () => {
    expect(keys("date", "desc")).toEqual(["new", "mid", "old"]);
  });

  it("sorts by date, oldest first", () => {
    expect(keys("date", "asc")).toEqual(["old", "mid", "new"]);
  });

  it("sorts by absolute amount", () => {
    expect(keys("amount", "desc")).toEqual(["mid", "old", "new"]);
    expect(keys("amount", "asc")).toEqual(["new", "old", "mid"]);
  });

  it("keeps input order for ties and does not mutate the input", () => {
    const tied = rows([tx({ id: "x" }), tx({ id: "y" })]);
    expect(sortLedgerRows(tied, "date", "desc").map((r) => r.key)).toEqual([
      "transaction:x",
      "transaction:y",
    ]);
    expect(all.map((r) => r.key)).toEqual([
      "transaction:old",
      "transaction:new",
      "transaction:mid",
    ]);
  });
});

describe("ledgerTotals", () => {
  it("sums income and expenses (installments included), ignoring investments", () => {
    const all = rows(
      [
        tx({ id: "a", amount: 100 }),
        tx({ id: "b", type: "INCOME", amount: 1000 }),
        tx({ id: "c", type: "INVESTMENT", amount: 400 }),
      ],
      [inst({ amount: 50 })],
    );
    expect(ledgerTotals(all)).toEqual({ income: 1000, expenses: 150, balance: 850 });
  });
});

describe("facetCounts", () => {
  it("counts rows per value of a facet", () => {
    const all = rows(
      [tx({ id: "a" }), tx({ id: "b" }), tx({ id: "c", paymentMethod: "BOLETO" })],
      [inst()],
    );
    expect(facetCounts(all, "payment")).toEqual(
      new Map([
        ["PIX", 2],
        ["Boleto", 1],
        ["Nubank", 1],
      ]),
    );
    expect(facetCounts(all, "categoryParentId").get("food")).toBe(3);
    expect(facetCounts(all, "type").get("EXPENSE")).toBe(4);
  });

  it("skips rows without a value", () => {
    const all = rows([tx({ categoryId: null })]);
    expect(facetCounts(all, "categoryParentId").size).toBe(0);
  });
});

describe("formatting", () => {
  const brl = (n: number) => `R$ ${n}`;

  it("formats a short day-month date", () => {
    expect(shortDate("2026-12-09")).toBe("09 dez");
    expect(shortDate("2026-01-31")).toBe("31 jan");
    expect(shortDate(null)).toBe("—");
  });

  it("describes installments and recurring rows", () => {
    expect(describeDetail({ kind: "installment", number: 3, of: 10, total: 4990 }, brl)).toBe(
      "parcela 3 de 10 · total R$ 4990",
    );
    expect(describeDetail({ kind: "installment", number: 2, of: null, total: null }, brl)).toBe(
      "parcela 2",
    );
    expect(describeDetail({ kind: "recurring" }, brl)).toBe("recorrente");
    expect(describeDetail(null, brl)).toBeNull();
  });
});
