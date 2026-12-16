import { normalizeText, removeWords, wordsIn } from "../../../src/domain/services/QuestionText";

it("normalizes case and accents", () => {
  expect(normalizeText("Março ÁGUA")).toBe("marco agua");
});

it("finds whole words, singular or plural, ignoring accents", () => {
  expect(wordsIn("quanto em passeios e agua", ["Passeio", "Água", "Gua"])).toEqual([
    "Passeio",
    "Água",
  ]);
});

it("does not find part of a hyphenated word", () => {
  expect(wordsIn("na sexta-feira", ["Feira"])).toEqual([]);
});

it("removes only the given whole words, reading punctuation literally", () => {
  expect(removeWords("casa (2) casamento", ["casa", "(2)"]).trim()).toBe("casamento");
});
