import { buildPersonSummaries, combineMonthViews } from "@/components/people/personSummaries";

const people = [
  { id: "ana", name: "Ana", createdAt: "2026-02-10T12:00:00.000Z" },
  { id: "fe", name: "Felipe", createdAt: "2026-01-05T12:00:00.000Z" },
];
const categories = [
  { id: "mercado", name: "Mercado", parentId: null },
  { id: "transporte", name: "Transporte", parentId: null },
];
const cards = [
  { id: "nu", name: "Nubank" },
  { id: "xp", name: "XP" },
];

describe("buildPersonSummaries", () => {
  it("sums each person's expenses and installments, largest spender first", () => {
    const { household, people: rows } = buildPersonSummaries({
      people,
      transactions: [
        {
          type: "EXPENSE",
          amount: 100,
          personId: "ana",
          categoryId: "mercado",
          paymentMethod: "PIX",
        },
        { type: "INCOME", amount: 5000, personId: "ana", categoryId: null, paymentMethod: "PIX" },
        {
          type: "EXPENSE",
          amount: 50,
          personId: "fe",
          categoryId: "transporte",
          paymentMethod: "DEBIT_CARD",
        },
      ],
      installments: [{ amount: 250, personId: "fe", categoryId: "transporte", creditCardId: "nu" }],
      categories,
      cards,
    });

    expect(household.spent).toBe(400);
    expect(household.sharePct).toBe(100);
    expect(household.topCategory).toBe("Transporte");
    expect(household.payments).toEqual(["Nubank", "PIX"]);

    expect(rows.map((r) => [r.name, r.spent, r.sharePct])).toEqual([
      ["Felipe", 300, 75],
      ["Ana", 100, 25],
    ]);
    expect(rows[0].topCategory).toBe("Transporte");
    expect(rows[0].payments).toEqual(["Nubank", "Débito"]);
    expect(rows[0].createdAt).toBe("2026-01-05T12:00:00.000Z");
  });

  it("keeps a person with no spending, with empty details and zero share", () => {
    const { household, people: rows } = buildPersonSummaries({
      people,
      transactions: [],
      installments: [],
      categories,
      cards,
    });
    expect(household).toEqual({ spent: 0, sharePct: 0, topCategory: null, payments: [] });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ spent: 0, sharePct: 0, topCategory: null, payments: [] });
  });

  it("labels uncategorized spending and skips unknown payment sources", () => {
    const { people: rows } = buildPersonSummaries({
      people: [people[0]],
      transactions: [
        { type: "EXPENSE", amount: 30, personId: "ana", categoryId: null, paymentMethod: "" },
      ],
      installments: [{ amount: 10, personId: "ana", categoryId: "mercado", creditCardId: null }],
      categories,
      cards,
    });
    expect(rows[0].topCategory).toBe("Sem categoria");
    expect(rows[0].payments).toEqual([]);
  });

  it("shows at most two payment sources", () => {
    const { people: rows } = buildPersonSummaries({
      people: [people[0]],
      transactions: [
        { type: "EXPENSE", amount: 10, personId: "ana", categoryId: null, paymentMethod: "PIX" },
        { type: "EXPENSE", amount: 30, personId: "ana", categoryId: null, paymentMethod: "CASH" },
      ],
      installments: [{ amount: 20, personId: "ana", categoryId: null, creditCardId: "xp" }],
      categories,
      cards,
    });
    expect(rows[0].payments).toEqual(["Dinheiro", "XP"]);
  });
});

describe("combineMonthViews", () => {
  const jan = {
    transactions: [{ type: "EXPENSE", amount: 10, personId: "ana" }],
    installments: [{ amount: 5, personId: "ana" }],
  };
  const feb = { transactions: [{ type: "EXPENSE", amount: 20, personId: "fe" }], installments: [] };

  it("puts the months' entries together", () => {
    expect(combineMonthViews([jan, feb])).toEqual({
      transactions: [...jan.transactions, ...feb.transactions],
      installments: jan.installments,
    });
  });

  it("is null when any month failed to load, so a partial sum is never shown", () => {
    expect(combineMonthViews([jan, null, feb])).toBeNull();
  });
});
