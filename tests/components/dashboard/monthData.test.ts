import { buildCategoryBreakdown, computeMonthTotals } from "@/components/dashboard/monthData";

describe("computeMonthTotals", () => {
  it("adds installments to expenses and derives the balance", () => {
    const totals = computeMonthTotals(
      [
        { type: "INCOME", amount: 1000 },
        { type: "EXPENSE", amount: 200 },
        { type: "INVESTMENT", amount: 999 },
      ],
      [{ amount: 50 }],
    );
    expect(totals).toEqual({ income: 1000, expenses: 250, balance: 750 });
  });
});

describe("buildCategoryBreakdown", () => {
  const categories = [
    { id: "a", name: "Mercado", parentId: null },
    { id: "b", name: "Moradia", parentId: null },
  ];

  it("groups expenses and installments by category, largest first", () => {
    const rows = buildCategoryBreakdown(
      [
        { type: "EXPENSE", amount: 100, categoryId: "a" },
        { type: "INCOME", amount: 5000, categoryId: "a" },
        { type: "EXPENSE", amount: 300, categoryId: "b" },
      ],
      [{ amount: 100, categoryId: null }],
      categories,
    );
    expect(rows.map((r) => [r.name, r.value])).toEqual([
      ["Moradia", 300],
      ["Mercado", 100],
      ["Sem categoria", 100],
    ]);
    expect(rows[0].pct).toBeCloseTo(60);
  });

  it("folds categories past the top N into Outros", () => {
    const many = Array.from({ length: 4 }, (_, i) => ({
      type: "EXPENSE",
      amount: 10 - i,
      categoryId: `c${i}`,
    }));
    const cats = many.map((t) => ({ id: t.categoryId, name: t.categoryId, parentId: null }));
    const rows = buildCategoryBreakdown(many, [], cats, 2);
    expect(rows.map((r) => r.name)).toEqual(["c0", "c1", "Outros"]);
    expect(rows[2].value).toBe(15);
  });

  it("folds the overflow into an existing category called Outros instead of repeating it", () => {
    const named = Array.from({ length: 4 }, (_, i) => ({
      id: `c${i}`,
      name: i === 1 ? "Outros" : `Cat ${i}`,
      parentId: null,
    }));
    const rows = buildCategoryBreakdown(
      named.map((c, i) => ({ type: "EXPENSE", amount: 400 - i * 100, categoryId: c.id })),
      [],
      named,
      2,
    );
    expect(rows.map((r) => [r.name, r.value])).toEqual([
      ["Cat 0", 400],
      ["Outros", 600],
    ]);
  });

  it("keeps each category's amount per person, folding them into Outros too", () => {
    const named = [
      { id: "x", name: "X", parentId: null },
      { id: "y", name: "Y", parentId: null },
      { id: "z", name: "Z", parentId: null },
    ];
    const rows = buildCategoryBreakdown(
      [
        { type: "EXPENSE", amount: 500, categoryId: "x", personId: "a" },
        { type: "EXPENSE", amount: 100, categoryId: "x", personId: "b" },
        { type: "EXPENSE", amount: 200, categoryId: "y", personId: "b" },
      ],
      [{ amount: 50, categoryId: "z", personId: null }],
      named,
      1,
    );
    expect(rows[0]).toMatchObject({ name: "X", value: 600, byPerson: { a: 500, b: 100 } });
    expect(rows[1]).toMatchObject({ name: "Outros", value: 250, byPerson: { b: 200 } });
  });
});
