import type { InstallmentRecord } from "../../../src/domain/repositories/ICreditCardPurchaseRepository";
import type { TransactionRecord } from "../../../src/domain/repositories/ITransactionRepository";
import {
  categoryLabels,
  categoryWithDescendants,
  resolveMonth,
  summarizeExpenses,
} from "../../../src/domain/services/ExpenseQueryRules";

const category = (id: string, name: string, parentId: string | null = null) => ({
  id,
  name,
  parentId,
});

const transaction = (overrides: Partial<TransactionRecord> = {}): TransactionRecord => ({
  id: "t",
  personId: "p1",
  type: "EXPENSE",
  amount: 10,
  date: new Date("2026-03-10T00:00:00Z"),
  description: "Padaria",
  paymentMethod: "PIX",
  source: null,
  categoryId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const installment = (overrides: Partial<InstallmentRecord> = {}): InstallmentRecord => ({
  id: "i",
  creditCardPurchaseId: "c",
  personId: "p1",
  installmentNumber: 2,
  numberOfInstallments: 12,
  amount: 30,
  dueYear: 2026,
  dueMonth: 4,
  transactionYear: 2026,
  transactionMonth: 3,
  isPaid: false,
  categoryId: null,
  purchaseDescription: "Geladeira",
  purchaseDate: new Date("2026-02-05T00:00:00Z"),
  ...overrides,
});

describe("categoryLabels", () => {
  it('labels duplicate names as "Parent > Child"', () => {
    const labels = categoryLabels([
      category("casa", "Casa"),
      category("carro", "Carro"),
      category("s1", "Seguro", "casa"),
      category("s2", "Seguro", "carro"),
    ]);

    expect(Array.from(labels)).toEqual([
      ["Casa", "casa"],
      ["Carro", "carro"],
      ["Casa > Seguro", "s1"],
      ["Carro > Seguro", "s2"],
    ]);
  });
});

describe("categoryLabels with repeated names at any depth", () => {
  it("uses the full path when the parent is not enough", () => {
    const labels = categoryLabels([
      category("casa", "Casa"),
      category("carro", "Carro"),
      category("m1", "Manutenção", "casa"),
      category("m2", "Manutenção", "carro"),
      category("s1", "Seguro", "m1"),
      category("s2", "Seguro", "m2"),
    ]);

    expect(labels.get("Casa > Manutenção > Seguro")).toBe("s1");
    expect(labels.get("Carro > Manutenção > Seguro")).toBe("s2");
  });

  it("never drops one of two identical siblings", () => {
    const labels = categoryLabels([
      category("casa", "Casa"),
      category("s1", "Seguro", "casa"),
      category("s2", "Seguro", "casa"),
    ]);

    expect(labels.get("Casa > Seguro")).toBe("s1");
    expect(labels.get("Casa > Seguro (2)")).toBe("s2");
  });
});

describe("categoryWithDescendants", () => {
  it("includes every level of subcategory", () => {
    const ids = categoryWithDescendants("a", [
      category("c", "C", "b"),
      category("a", "A"),
      category("b", "B", "a"),
      category("x", "X"),
    ]);

    expect(Array.from(ids).sort()).toEqual(["a", "b", "c"]);
  });
});

describe("resolveMonth", () => {
  const today = { year: 2026, month: 1 };
  const none = { month: null, year: null, relativeMonth: null };

  it.each([
    ["previous month", { ...none, relativeMonth: "previous" as const }, 2025, 12],
    ["current month", { ...none, relativeMonth: "current" as const }, 2026, 1],
    ["a later month without year", { ...none, month: 3 }, 2025, 3],
    ["this month without year", { ...none, month: 1 }, 2026, 1],
    ["an explicit year", { ...none, month: 3, year: 2026 }, 2026, 3],
    ["nothing", none, 2026, 1],
  ])("resolves %s", (_name, query, year, month) => {
    expect(resolveMonth(query, today)).toEqual({ year, month });
  });
});

describe("summarizeExpenses", () => {
  it("sums only expenses, to the cent", () => {
    const result = summarizeExpenses(
      {
        transactions: [
          transaction({ amount: 10.1 }),
          transaction({ amount: 0.2 }),
          transaction({ type: "INCOME", amount: 500 }),
          transaction({ type: "INVESTMENT", amount: 100 }),
        ],
        installments: [installment()],
      },
      null,
    );

    expect(result.total).toBe(40.3);
    expect(result.entries).toHaveLength(3);
  });

  it("filters by category set, leaving out uncategorized entries", () => {
    const result = summarizeExpenses(
      {
        transactions: [
          transaction({ amount: 1, categoryId: "a" }),
          transaction({ amount: 2, categoryId: "other" }),
          transaction({ amount: 4 }),
        ],
        installments: [installment({ categoryId: "a" }), installment()],
      },
      new Set(["a"]),
    );

    expect(result.total).toBe(31);
  });

  it("describes installments and lists newest first", () => {
    const { entries } = summarizeExpenses(
      { transactions: [transaction()], installments: [installment()] },
      null,
    );

    expect(entries.map((e) => e.description)).toEqual(["Padaria", "Geladeira (2/12)"]);
    expect(entries[1].date).toEqual(new Date("2026-02-05T00:00:00Z"));
  });
});
