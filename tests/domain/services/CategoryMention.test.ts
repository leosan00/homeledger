import { findMentionedCategory } from "../../../src/domain/services/CategoryMention";

const labels = [
  "Alimentação",
  "Mercado",
  "Restaurante",
  "Aluguel",
  "Aluguel de carro",
  "Lazer > Outros",
  "Saúde > Outros",
  "Casa > Seguro (2)",
  "Inglês",
];

const find = (question: string, people: string[] = []) =>
  findMentionedCategory(question, labels, people);

describe("findMentionedCategory", () => {
  it.each([
    ["quanto gastei em mercado?", "Mercado"],
    ["aulas de ingles", "Inglês"],
    ["quanto deixei em restaurantes?", "Restaurante"],
    ["gastos com seguro", "Casa > Seguro (2)"],
    ["quanto foi o aluguel de carro?", "Aluguel de carro"],
  ])("finds the category named in %s", (question, label) => {
    expect(find(question)).toEqual({ kind: "one", label });
  });

  it.each([
    ["no category name is written", "quanto foi de gasolina?"],
    ["a name is only part of a word", "quanto no supermercado?"],
    ["two categories share the written name", "quanto em outros?"],
  ])("leaves it to the model when %s", (_name, question) => {
    expect(find(question)).toEqual({ kind: "none" });
  });

  it("reports when the question names different categories", () => {
    expect(find("mercado e restaurante")).toEqual({ kind: "several" });
  });

  it("does not take a person's name for a category", () => {
    expect(find("quanto o Mercado gastou?", ["Mercado"])).toEqual({ kind: "none" });
  });
});
