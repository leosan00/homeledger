import { buildCategoryGroups } from "../../../src/domain/services/CategoryBudgets";

const categories = [
  { id: "food", name: "Alimentação", parentId: null, monthlyBudget: 1000 },
  { id: "mercado", name: "Supermercado", parentId: "food" },
  { id: "padaria", name: "Padaria", parentId: "food" },
  { id: "home", name: "Moradia", parentId: null, monthlyBudget: null },
  { id: "luz", name: "Energia", parentId: "home" },
  { id: "income", name: "Receitas", parentId: null },
  { id: "salario", name: "Salário", parentId: "income" },
];

describe("buildCategoryGroups", () => {
  const result = buildCategoryGroups({
    categories,
    transactions: [
      { type: "EXPENSE", amount: 300, categoryId: "mercado" },
      { type: "EXPENSE", amount: 50, categoryId: "padaria" },
      { type: "EXPENSE", amount: 200, categoryId: "luz" },
      { type: "INCOME", amount: 9000, categoryId: "salario" },
      { type: "EXPENSE", amount: 10, categoryId: null },
    ],
    installments: [{ amount: 800, categoryId: "mercado" }],
  });

  it("sums each group's expenses, subcategories and installments included, largest first", () => {
    expect(result.groups.map((g) => [g.name, g.spent])).toEqual([
      ["Alimentação", 1150],
      ["Moradia", 200],
      ["Receitas", 0],
    ]);
  });

  it("lists subcategories with their own spending, largest first", () => {
    const food = result.groups[0];
    expect(food.children.map((c) => [c.name, c.spent])).toEqual([
      ["Supermercado", 1100],
      ["Padaria", 50],
    ]);
  });

  it("keeps income apart from spending", () => {
    const receitas = result.groups.find((g) => g.name === "Receitas");
    expect(receitas?.received).toBe(9000);
    expect(receitas?.spent).toBe(0);
  });

  it("computes the budget use and flags groups over budget", () => {
    const food = result.groups[0];
    expect(food.usagePct).toBe(115);
    expect(food.overBudget).toBe(true);
    const home = result.groups[1];
    expect(home.usagePct).toBeNull();
    expect(home.overBudget).toBe(false);
  });

  it("totals spending and budget only over groups that have a budget", () => {
    expect(result.budget).toEqual({ spent: 1150, total: 1000, pct: 115 });
  });

  it("has no budget summary when no group has a budget", () => {
    const none = buildCategoryGroups({
      categories: categories.map((c) => ({ ...c, monthlyBudget: null })),
      transactions: [],
      installments: [],
    });
    expect(none.budget).toBeNull();
  });

  it("treats a zero budget with spending as over budget", () => {
    const zero = buildCategoryGroups({
      categories: [{ id: "g", name: "G", parentId: null, monthlyBudget: 0 }],
      transactions: [{ type: "EXPENSE", amount: 5, categoryId: "g" }],
      installments: [],
    });
    expect(zero.groups[0].overBudget).toBe(true);
    expect(zero.groups[0].usagePct).toBeNull();
  });

  it("counts spending in deeper subcategories toward their group and subcategory", () => {
    const nested = buildCategoryGroups({
      categories: [
        { id: "g", name: "Lazer", parentId: null, monthlyBudget: 100 },
        { id: "viagem", name: "Viagem", parentId: "g" },
        { id: "hotel", name: "Hotel", parentId: "viagem" },
        { id: "suite", name: "Suíte", parentId: "hotel" },
      ],
      transactions: [
        { type: "EXPENSE", amount: 30, categoryId: "viagem" },
        { type: "EXPENSE", amount: 50, categoryId: "hotel" },
        { type: "EXPENSE", amount: 40, categoryId: "suite" },
        { type: "INCOME", amount: 5, categoryId: "suite" },
      ],
      installments: [{ amount: 10, categoryId: "suite" }],
    });
    const group = nested.groups[0];
    expect(group.spent).toBe(130);
    expect(group.received).toBe(5);
    expect(group.usagePct).toBe(130);
    expect(group.overBudget).toBe(true);
    expect(group.children).toEqual([{ id: "viagem", name: "Viagem", spent: 130, received: 5 }]);
  });

  it("shows each subcategory's income, so they add up to the group's", () => {
    const receitas = result.groups.find((g) => g.name === "Receitas");
    expect(receitas?.children).toEqual([
      { id: "salario", name: "Salário", spent: 0, received: 9000 },
    ]);
  });

  it("orders income subcategories by what they received", () => {
    const income = buildCategoryGroups({
      categories: [
        { id: "r", name: "Receitas", parentId: null },
        { id: "a", name: "Aluguel", parentId: "r" },
        { id: "s", name: "Salário", parentId: "r" },
      ],
      transactions: [
        { type: "INCOME", amount: 100, categoryId: "a" },
        { type: "INCOME", amount: 900, categoryId: "s" },
      ],
      installments: [],
    });
    expect(income.groups[0].children.map((c) => c.name)).toEqual(["Salário", "Aluguel"]);
  });

  it("counts investment contributions as money going out of the group", () => {
    const invest = buildCategoryGroups({
      categories: [
        { id: "inv", name: "Investimentos", parentId: null },
        { id: "aportes", name: "Aportes", parentId: "inv" },
        { id: "milhas", name: "Milhas", parentId: "inv" },
      ],
      transactions: [
        { type: "INVESTMENT", amount: 3500, categoryId: "aportes" },
        { type: "EXPENSE", amount: 355.95, categoryId: "aportes" },
      ],
      installments: [{ amount: 1329.54, categoryId: "milhas" }],
    });
    const group = invest.groups[0];
    expect(group.spent).toBeCloseTo(5185.49);
    expect(group.children.map((c) => [c.name, c.spent])).toEqual([
      ["Aportes", 3855.95],
      ["Milhas", 1329.54],
    ]);
  });
});
