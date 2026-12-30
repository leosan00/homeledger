import {
  buildPersonSeries,
  seriesWithData,
  splitByPerson,
  topSeriesKey,
  UNASSIGNED_KEY,
} from "@/components/dashboard/personSeries";

const people = [
  { id: "a", name: "Ana" },
  { id: "b", name: "Bia" },
];

describe("buildPersonSeries", () => {
  it("stacks by person only in the household view with two or more people", () => {
    expect(buildPersonSeries(people, "a")).toBeNull();
    expect(buildPersonSeries([people[0]], "")).toBeNull();
    const series = buildPersonSeries(people, "");
    expect(series?.map((s) => s.name)).toEqual(["Ana", "Bia", "Sem pessoa"]);
    expect(series?.[0].colors).toEqual({
      income: "hsl(var(--person-1))",
      expense: "hsl(var(--person-expense-1))",
      investment: "hsl(var(--person-invest-1))",
    });
    expect(series?.[2].colors.expense).toBe("hsl(var(--chart-unassigned))");
  });
});

describe("splitByPerson", () => {
  const series = buildPersonSeries(people, "") ?? [];

  it("puts what no listed person owns into Sem pessoa so the stack adds up", () => {
    expect(splitByPerson(1000, { a: 600, b: 300, gone: 50 }, series)).toEqual({
      p_a: 600,
      p_b: 300,
      [UNASSIGNED_KEY]: 100,
    });
  });

  it("prefixes keys so income and expense stacks can share one row", () => {
    expect(splitByPerson(0.3, { a: 0.1, b: 0.2 }, series, "inc_")).toEqual({
      inc_p_a: 0.1,
      inc_p_b: 0.2,
      [`inc_${UNASSIGNED_KEY}`]: 0,
    });
  });
});

describe("seriesWithData", () => {
  it("keeps only series with a positive value in some row", () => {
    const series = buildPersonSeries(people, "") ?? [];
    const rows = [
      { inc_p_a: 10, exp_p_b: 0 },
      { inc_p_a: 0, exp_p_b: 5 },
    ];
    expect(seriesWithData(series, rows, ["inc_", "exp_"]).map((s) => s.name)).toEqual([
      "Ana",
      "Bia",
    ]);
  });
});

describe("topSeriesKey", () => {
  it("finds the topmost segment that is actually drawn", () => {
    const series = buildPersonSeries(people, "") ?? [];
    expect(topSeriesKey({ p_a: 5, p_b: 0, [UNASSIGNED_KEY]: 0 }, series)).toBe("p_a");
    expect(topSeriesKey({ p_a: 0, p_b: 0 }, series)).toBeNull();
  });
});
