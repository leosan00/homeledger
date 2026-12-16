import { readQuestionDates } from "../../../src/domain/services/QuestionDates";

const none = { month: null, year: null, relativeMonth: null };

describe("readQuestionDates", () => {
  it.each([
    ["Quanto gastei em mercado em março?", { ...none, month: 3 }],
    ["quanto foi em MARCO", { ...none, month: 3 }],
    ["restaurante em janeiro de 2026", { ...none, month: 1, year: 2026 }],
    ["total de 02/2026", { ...none, month: 2, year: 2026 }],
    ["Quanto gastei este mês?", { ...none, relativeMonth: "current" }],
    ["delivery nesse mes", { ...none, relativeMonth: "current" }],
    ["transporte no mês passado", { ...none, relativeMonth: "previous" }],
    ["contas no último mês", { ...none, relativeMonth: "previous" }],
    ["quanto gastei em mercado?", none],
  ])("reads %s", (question, expected) => {
    expect(readQuestionDates(question)).toEqual(expected);
  });

  // Anything else would silently be answered with the current month.
  it.each([
    "Compare março com abril",
    "este mês comparado ao mês passado",
    "nos últimos meses",
    "quanto gastei essa semana?",
    "quanto gastei hoje?",
    "quanto gastei ontem?",
    "no primeiro semestre",
    "quanto gastei no dia 12/03?",
    "quanto gastei no mês que vem?",
  ])("rejects a period it cannot total: %s", (question) => {
    expect(readQuestionDates(question)).toBeNull();
  });

  it.each([
    ["nos últimos 3 meses", { kind: "last", months: 3 }],
    ["nos ultimos três meses", { kind: "last", months: 3 }],
    ["de janeiro a março", { kind: "between", from: 1, to: 3, year: null }],
    ["entre novembro e fevereiro de 2026", { kind: "between", from: 11, to: 2, year: 2026 }],
    ["quanto gastei desde março?", { kind: "since", month: 3, year: null }],
    ["desde março de 2025", { kind: "since", month: 3, year: 2025 }],
    ["Quanto gastei em 2026?", { kind: "year", year: 2026 }],
    ["neste ano", { kind: "year", year: "current" }],
    ["quanto gastei no ano passado?", { kind: "year", year: "previous" }],
  ])("reads the range in %s", (question, period) => {
    expect(readQuestionDates(question)).toEqual({ ...none, period });
  });

  it.each([
    "nos últimos 30 meses",
    "nos últimos 0 meses",
    "de janeiro a março comparado com abril",
    "desde março até maio",
    "em março e de maio a junho",
    "de janeiro de 2025 a março",
    "em 2025 e 2026",
    "este ano e o ano passado",
    "até março",
    "a partir de março",
    "gastos acima de 2000 reais",
  ])("rejects a range it cannot total: %s", (question) => {
    expect(readQuestionDates(question)).toBeNull();
  });

  it("does not read a person called Marco as March", () => {
    expect(readQuestionDates("Quanto o Marco gastou em abril?", ["Marco"])).toEqual({
      ...none,
      month: 4,
    });
  });
});
