import cases from "../../scripts/chat-eval/cases.json";
import holdout from "../../scripts/chat-eval/holdout.json";
import { type CaseResult, summarize } from "../../scripts/chat-eval/score";
import { type ExpenseQuery, UNKNOWN } from "../../src/domain/entities/ExpenseQuery";

const expected: ExpenseQuery = {
  action: "total",
  category: "Mercado",
  month: 3,
  year: null,
  relativeMonth: null,
  person: null,
};

const result = (actual: ExpenseQuery | null = expected, ms = 1000): CaseResult => ({
  question: "q",
  expected,
  actual,
  ms,
});

const run = (correct: number, wrong: number, ms = 30_000) =>
  summarize([
    ...Array.from({ length: correct }, () => result(expected, ms)),
    ...Array.from({ length: wrong }, () => result(null, ms)),
  ]);

describe("summarize", () => {
  it.each([
    ["action", "unsupported"],
    ["category", "Lazer"],
    ["month", 4],
    ["year", 2026],
    ["relativeMonth", "current"],
    ["person", "Ana"],
  ])("counts a wrong %s as a failure", (field, value) => {
    const summary = summarize([result({ ...expected, [field]: value } as ExpenseQuery)]);

    expect(summary.correct).toBe(0);
    expect(summary.failures).toHaveLength(1);
  });

  it("treats no month at all as the current month, as the app does", () => {
    const current: ExpenseQuery = { ...expected, month: null, relativeMonth: "current" };
    const none: ExpenseQuery = { ...expected, month: null };

    expect(summarize([{ ...result(none), expected: current }]).correct).toBe(1);
    expect(summarize([{ ...result(current), expected: none }]).correct).toBe(1);
  });

  it("counts interpreter errors apart from wrong answers", () => {
    expect(run(18, 2).errors).toBe(2);
  });

  it("passes at 17 of 20 with a median of 30 seconds", () => {
    expect(run(17, 3)).toMatchObject({ correct: 17, total: 20, medianMs: 30_000, passed: true });
  });

  it("fails at 16 of 20", () => {
    expect(run(16, 4).passed).toBe(false);
  });

  it("fails when the median is over 30 seconds", () => {
    expect(run(20, 0, 30_001).passed).toBe(false);
  });

  it("averages the two middle times and reports the slowest", () => {
    const summary = summarize([10, 40, 20, 30].map((ms) => result(expected, ms)));

    expect(summary).toMatchObject({ medianMs: 25, maxMs: 40 });
  });
});

describe("cases.json", () => {
  it("has 20 cases that only expect listed names", () => {
    const categories = [...cases.categories, UNKNOWN, null];
    const people = [...cases.people, UNKNOWN, null];

    expect(cases.cases).toHaveLength(20);
    for (const { expected: query } of cases.cases) {
      expect(categories).toContain(query.category);
      expect(people).toContain(query.person);
    }
  });
});

describe("holdout.json", () => {
  it("has 10 new questions that only expect listed categories and no listed person", () => {
    const tuned = cases.cases.map((c) => c.question);

    expect(holdout.cases).toHaveLength(10);
    for (const { question, expected: query } of holdout.cases) {
      expect(tuned).not.toContain(question);
      expect([...cases.categories, UNKNOWN, null]).toContain(query.category);
      expect([UNKNOWN, null]).toContain(query.person);
    }
  });
});
