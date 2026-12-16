import {
  readSearch,
  type SearchRecord,
  searchExpenses,
} from "../../../src/domain/services/ExpenseSearch";

const today = { year: 2027, month: 1 };
const read = (query: string) => readSearch(query, ["Ana", "Leo"], today);
const anything = { words: [], person: null, month: null, year: null };

describe("readSearch", () => {
  it("separates the words from the month and year", () => {
    expect(read("quanto foi a passagem do cruzeiro em março de 2026?")).toEqual({
      words: ["passagem", "cruzeiro"],
      person: null,
      month: 3,
      year: 2026,
    });
  });

  it("reads a relative month and gives a month without year its latest occurrence", () => {
    expect(read("hotel no mês passado")).toMatchObject({ month: 12, year: 2026 });
    expect(read("hotel neste mês")).toMatchObject({ month: 1, year: 2027 });
    expect(read("hotel em março")).toMatchObject({ words: ["hotel"], month: 3, year: 2026 });
    expect(read("hotel 03/2025")).toMatchObject({ words: ["hotel"], month: 3, year: 2025 });
  });

  it("filters by a year alone", () => {
    expect(read("hotel em 2026")).toMatchObject({ words: ["hotel"], month: null, year: 2026 });
  });

  it("takes a stored person name as the person, not as a word", () => {
    expect(read("cruzeiro da Ana")).toMatchObject({ words: ["cruzeiro"], person: "Ana" });
  });

  it("does not choose between two people", () => {
    expect(read("cruzeiro da Ana e do Leo")).toMatchObject({ person: null });
  });

  it("keeps words that the totals chat reads as dates", () => {
    expect(read("presente de natal").words).toEqual(["presente", "natal"]);
    expect(read("almoço sexta").words).toEqual(["almoco", "sexta"]);
  });

  it("has no words for a query of filler", () => {
    expect(read("quanto foi?").words).toEqual([]);
  });
});

const record = (description: string, over: Partial<SearchRecord> = {}): SearchRecord => ({
  kind: "expense",
  description,
  date: new Date("2026-03-10T00:00:00Z"),
  categoryId: null,
  shares: [{ personId: "a", amount: 100 }],
  ...over,
});

const search = (records: SearchRecord[], query: string, personId: string | null = null) =>
  searchExpenses(records, read(query), personId);
const names = (records: SearchRecord[], query: string) =>
  search(records, query).rows.map((r) => r.description);

describe("searchExpenses", () => {
  it("returns nothing without words", () => {
    expect(searchExpenses([record("Cruzeiro")], anything, null)).toEqual({
      rows: [],
      recurring: [],
    });
  });

  it("ignores accents, capitals and plurals both ways", () => {
    expect(names([record("PASSAGENS aéreas")], "passagem aerea")).toEqual(["PASSAGENS aéreas"]);
    expect(names([record("Aviões")], "avião")).toEqual(["Aviões"]);
    expect(names([record("Passagem")], "passagens")).toEqual(["Passagem"]);
  });

  it("leaves out a row that matches no word", () => {
    expect(names([record("Padaria")], "cruzeiro")).toEqual([]);
  });

  it("puts rows with every word first, then the newest", () => {
    const rows = search(
      [
        record("Cruzeiro taxas", { date: new Date("2026-05-01T00:00:00Z") }),
        record("Passagem cruzeiro", { date: new Date("2026-01-01T00:00:00Z") }),
        record("Passagem do cruzeiro", { date: new Date("2026-02-01T00:00:00Z") }),
      ],
      "passagem cruzeiro",
    ).rows;

    expect(rows.map((r) => [r.description, r.matchesAll])).toEqual([
      ["Passagem do cruzeiro", true],
      ["Passagem cruzeiro", true],
      ["Cruzeiro taxas", false],
    ]);
  });

  it("filters by month and year of the UTC date", () => {
    const records = [
      record("Hotel A", { date: new Date("2026-03-01T00:00:00Z") }),
      record("Hotel B", { date: new Date("2025-03-31T23:00:00Z") }),
      record("Hotel C", { date: new Date("2026-04-01T00:00:00Z") }),
    ];

    expect(names(records, "hotel em março de 2026")).toEqual(["Hotel A"]);
    expect(names(records, "hotel em 2025")).toEqual(["Hotel B"]);
  });

  it("shows a refund as negative", () => {
    expect(search([record("Cruzeiro", { kind: "refund" })], "cruzeiro").rows[0].amount).toBe(-100);
  });

  it("lists recurring expenses apart, when active in the month asked", () => {
    const rule = record("Seguro viagem", {
      kind: "recurring",
      date: new Date("2026-01-05T00:00:00Z"),
      endDate: new Date("2026-06-30T00:00:00Z"),
    });

    expect(search([rule], "seguro")).toMatchObject({ rows: [], recurring: [{ amount: 100 }] });
    expect(search([rule], "seguro em março de 2026").recurring).toHaveLength(1);
    expect(search([rule], "seguro em julho de 2026").recurring).toHaveLength(0);
    expect(search([rule], "seguro em 2026").recurring).toHaveLength(1);
    expect(search([rule], "seguro em 2027").recurring).toHaveLength(0);
  });

  it("shows the full value of a split purchase, or one person's share", () => {
    const purchase = record("Cruzeiro", {
      kind: "purchase",
      installments: 10,
      totalAmount: 4000,
      shares: [
        { personId: "a", amount: 2500.1 },
        { personId: "b", amount: 1499.9 },
      ],
    });

    expect(search([purchase], "cruzeiro").rows[0]).toMatchObject({
      amount: 4000,
      installments: 10,
      personIds: ["a", "b"],
    });
    expect(search([purchase], "cruzeiro", "b").rows[0]).toMatchObject({
      amount: 1499.9,
      personIds: ["b"],
    });
    expect(search([purchase], "cruzeiro", "c").rows).toEqual([]);
  });
});
