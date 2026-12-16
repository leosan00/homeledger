import { resolveMonths } from "../../../src/domain/services/ExpenseQueryRules";

const none = { month: null, year: null, relativeMonth: null };
const today = { year: 2026, month: 12 };
const months = (period: Parameters<typeof resolveMonths>[0]["period"], at = today) =>
  resolveMonths({ ...none, period }, at).map((m) => `${m.month}/${m.year}`);

it("is one month without a range", () => {
  expect(resolveMonths({ ...none, month: 3 }, today)).toEqual([{ year: 2026, month: 3 }]);
});

it("counts the last complete months, across a new year", () => {
  expect(months({ kind: "last", months: 3 })).toEqual(["9/2026", "10/2026", "11/2026"]);
  expect(months({ kind: "last", months: 2 }, { year: 2027, month: 1 })).toEqual([
    "11/2026",
    "12/2026",
  ]);
});

it("ends a range between two months at its latest occurrence", () => {
  const period = { kind: "between", from: 11, to: 2, year: null } as const;

  expect(months(period)).toEqual(["11/2025", "12/2025", "1/2026", "2/2026"]);
});

it("stops a range at the current month, and has nothing for a future one", () => {
  const year2027 = { kind: "between", from: 1, to: 3, year: 2027 } as const;

  expect(months({ kind: "between", from: 2, to: 5, year: 2026 }, { year: 2026, month: 3 })).toEqual(
    ["2/2026", "3/2026"],
  );
  expect(months(year2027)).toEqual([]);
});

it("runs from a month until the current one", () => {
  expect(months({ kind: "since", month: 10, year: null })).toEqual([
    "10/2026",
    "11/2026",
    "12/2026",
  ]);
  expect(months({ kind: "since", month: 12, year: null }, { year: 2026, month: 5 })).toHaveLength(
    6,
  );
});

it("takes this year up to now, and a past year whole", () => {
  expect(months({ kind: "year", year: "current" }, { year: 2026, month: 2 })).toEqual([
    "1/2026",
    "2/2026",
  ]);
  expect(months({ kind: "year", year: "previous" })).toHaveLength(12);
  expect(months({ kind: "year", year: 2027 })).toEqual([]);
});

it("has nothing for a range too long to add up", () => {
  expect(months({ kind: "since", month: 1, year: 2020 })).toEqual([]);
});
