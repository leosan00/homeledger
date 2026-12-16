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
    "Quanto gastei em 2026?",
    "Compare março com abril",
    "este mês comparado ao mês passado",
    "quanto gastei no ano passado?",
    "nos últimos 3 meses",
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

  it("does not read a person called Marco as March", () => {
    expect(readQuestionDates("Quanto o Marco gastou em abril?", ["Marco"])).toEqual({
      ...none,
      month: 4,
    });
  });
});
