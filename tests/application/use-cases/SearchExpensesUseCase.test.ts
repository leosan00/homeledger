import { searchExpensesUseCase } from "../../../src/application/use-cases/SearchExpensesUseCase";
import { AssistantUnavailableError } from "../../../src/domain/errors";

const date = new Date("2026-03-10T00:00:00Z");
const installment = (personId: string, amount: number) => ({ personId, amount });

const deps = () =>
  ({
    person: {
      findAll: async () => [
        { id: "a", name: "Ana" },
        { id: "l", name: "Leo" },
      ],
    },
    category: { findAll: async () => [{ id: "f", name: "Férias", parentId: null }] },
    transaction: {
      findAllExpenses: async () => [
        { description: "Cruzeiro bebidas", amount: 50, date, categoryId: "f", personId: "a" },
      ],
    },
    creditCardPurchase: {
      findAllPurchasesWithInstallments: async () => [
        {
          description: "Passagem cruzeiro",
          totalAmount: 4000,
          numberOfInstallments: 10,
          purchaseDate: date,
          categoryId: "f",
          personId: null,
          installments: [installment("a", 200), installment("l", 200), installment("a", 200)],
        },
      ],
    },
    creditCardRefund: {
      findAll: async () => [
        {
          description: "Estorno cruzeiro",
          amount: 30,
          refundDate: date,
          categoryId: null,
          personId: "a",
        },
      ],
    },
    recurring: {
      findAll: async () => [
        {
          type: "EXPENSE",
          description: "Clube cruzeiro",
          amount: 10,
          startDate: date,
          endDate: null,
          categoryId: null,
          personId: "l",
        },
        {
          type: "INCOME",
          description: "Renda cruzeiro",
          amount: 99,
          startDate: date,
          endDate: null,
          categoryId: null,
          personId: "l",
        },
      ],
    },
  }) as unknown as Parameters<typeof searchExpensesUseCase>[1];

const search = (query: string) =>
  searchExpensesUseCase({ query, today: { year: 2026, month: 12 } }, deps());

it("finds expenses, purchases, refunds and recurring expenses of everyone", async () => {
  const answer = await search("cruzeiro");

  expect(answer.rows.map((r) => [r.description, r.amount, r.personName])).toEqual(
    expect.arrayContaining([
      ["Cruzeiro bebidas", 50, "Ana"],
      ["Passagem cruzeiro", 4000, "Ana, Leo"],
      ["Estorno cruzeiro", -30, "Ana"],
    ]),
  );
  expect(answer.rows).toHaveLength(3);
  expect(answer.recurring.map((r) => r.description)).toEqual(["Clube cruzeiro"]);
  expect(answer).toMatchObject({ words: ["cruzeiro"], personName: null, month: null, year: null });
});

it("labels the category and keeps the installment count", async () => {
  const answer = await search("passagem");

  expect(answer.rows[0]).toMatchObject({ categoryLabel: "Férias", installments: 10 });
});

it("shows only the named person's share", async () => {
  const answer = await search("passagem da Ana");

  expect(answer.personName).toBe("Ana");
  expect(answer.rows[0]).toMatchObject({ amount: 400, personName: "Ana" });
});

// Points "passeio de navio" and anything with "cruzeiro" the same way, everything else apart.
const embedder = {
  embed: async (texts: string[]) => texts.map((t) => (/navio|cruzeiro/i.test(t) ? [1, 0] : [0, 1])),
};
const byMeaning = (query: string, other = embedder) =>
  searchExpensesUseCase(
    { query, today: { year: 2026, month: 12 } },
    { ...deps(), embedder: other },
  );

it("offers, apart, expenses that mean the same with other words", async () => {
  const answer = await byMeaning("viagem de navio");

  expect(answer.rows).toEqual([]);
  expect(answer.related.map((r) => r.description)).toContain("Passagem cruzeiro");
  expect(answer.related.every((r) => !r.matchesAll)).toBe(true);
  expect(answer.recurring.map((r) => r.description)).toContain("Clube cruzeiro");
  expect(answer.relatedUnavailable).toBe(false);
});

it("still searches the words when the model is unavailable", async () => {
  const down = {
    embed: async () => {
      throw new AssistantUnavailableError();
    },
  };

  const answer = await byMeaning("passagem", down);

  expect(answer.rows).toHaveLength(1);
  expect(answer).toMatchObject({ related: [], relatedUnavailable: true });
});

describe("with the assistant picking", () => {
  type Items = { description: string; category: string | null }[];
  const choosing = (...wanted: string[]) => ({
    pick: jest.fn(async (_search: string, items: Items) =>
      items.flatMap((item, i) => (wanted.includes(item.description) ? [i] : [])),
    ),
  });
  const ask = (query: string, picker: ReturnType<typeof choosing>, extra = {}) =>
    searchExpensesUseCase(
      { query, today: { year: 2026, month: 12 }, pick: true },
      { ...deps(), picker, ...extra },
    );
  const ticked = (rows: { description: string; matchesAll: boolean }[]) =>
    rows.map((r) => [r.description, r.matchesAll]);

  it("ticks only what the model chose, still listing the rest", async () => {
    const picker = choosing("Passagem cruzeiro");
    const answer = await ask("cruzeiro", picker);

    expect(answer.assistant).toBe("picked");
    expect(ticked(answer.rows)).toEqual(
      expect.arrayContaining([
        ["Passagem cruzeiro", true],
        ["Cruzeiro bebidas", false],
        ["Estorno cruzeiro", false],
      ]),
    );
  });

  it("sends the searched text, descriptions and categories, and nothing else", async () => {
    const picker = choosing();
    await ask("passagem da Ana em 2026", picker);

    expect(picker.pick).toHaveBeenCalledWith("passagem", [
      { description: "Passagem cruzeiro", category: "Férias" },
    ]);
  });

  it("keeps the usual ticks when the model picks nothing", async () => {
    const answer = await ask("cruzeiro", choosing());

    expect(answer.assistant).toBe("nothing");
    expect(answer.rows.every((r) => r.matchesAll)).toBe(true);
  });

  it("keeps the usual ticks when the model is unavailable", async () => {
    const picker = {
      pick: jest.fn(async (_search: string, _items: Items): Promise<number[]> => {
        throw new AssistantUnavailableError();
      }),
    };
    const answer = await ask("cruzeiro", picker);

    expect(answer.assistant).toBe("unavailable");
    expect(answer.rows.every((r) => r.matchesAll)).toBe(true);
  });

  // Seven unrelated descriptions, closer in meaning in the order of their numbers.
  const many = {
    findAllExpenses: async () =>
      Array.from({ length: 7 }, (_, i) => ({
        description: `item ${i}`,
        amount: 1,
        date,
        categoryId: null,
        personId: "a",
      })),
  };
  const ranking = {
    embed: async (texts: string[]) =>
      texts.map((t) => (/item/.test(t) ? [1, Number(t.slice(-1))] : [1, 0])),
  };
  const related = (rows: { description: string }[]) =>
    rows.map((r) => r.description).filter((d) => d.startsWith("item"));

  it("shows a row beyond the closest five only when the model picks it", async () => {
    const extra = { transaction: many, embedder: ranking };

    const picked = await ask("navio", choosing("item 6"), extra);
    expect(related(picked.related)).toContain("item 6");
    expect(related(picked.related)).not.toContain("item 5");

    const none = await ask("navio", choosing(), extra);
    expect(related(none.related)).not.toContain("item 6");
  });

  it("does not call the model for an empty search or an unclear period", async () => {
    const picker = choosing();

    expect((await ask("quanto gastei?", picker)).assistant).toBeNull();
    expect((await ask("cruzeiro desde março", picker)).assistant).toBeNull();
    expect(picker.pick).not.toHaveBeenCalled();
  });

  it("is not used unless asked for", async () => {
    const picker = choosing("x");
    const answer = await searchExpensesUseCase(
      { query: "cruzeiro", today: { year: 2026, month: 12 } },
      { ...deps(), picker },
    );

    expect(answer.assistant).toBeNull();
    expect(picker.pick).not.toHaveBeenCalled();
  });
});
