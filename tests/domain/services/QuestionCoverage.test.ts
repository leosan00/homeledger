import { unexplainedWords } from "../../../src/domain/services/QuestionCoverage";

it("accounts for asking words, months and years", () => {
  expect(unexplainedWords("Quanto foi que eu gastei em março de 2026?", ["eu"])).toEqual([]);
  expect(unexplainedWords("gastos do mês passado e 03/2026", [])).toEqual([]);
});

it("keeps the words that could change what was asked", () => {
  expect(unexplainedWords("quanto gastei no iFood sem aluguel?", [""])).toEqual([
    "ifood",
    "sem",
    "aluguel",
  ]);
});

it("accounts for the words it is told are explained", () => {
  expect(unexplainedWords("quanto a Ana gastou em mercado?", ["Ana", "Mercado"])).toEqual([]);
});
