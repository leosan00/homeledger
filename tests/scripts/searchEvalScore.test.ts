import { scoreSearch } from "../../scripts/search-eval/score";

it("separates found, found unticked, missed and unrelated rows", () => {
  expect(
    scoreSearch(
      ["Passagem cruzeiro", "Cruzeiro taxas", "MSC navio"],
      ["PASSAGEM CRUZEIRO", "Padaria", "Padaria"],
      ["Cruzeiro taxas", "Netflix"],
    ),
  ).toEqual({
    found: 1,
    foundUnticked: 1,
    missed: ["MSC navio"],
    unrelated: ["Padaria"],
    extra: ["Netflix"],
  });
});

it("counts every description that contains an expected text", () => {
  expect(
    scoreSearch(
      ["jogo", "remédio"],
      ["Jogo de tabuleiro", "Jogos de mesa"],
      ["Remedio da gripe", "Pão"],
    ),
  ).toEqual({ found: 2, foundUnticked: 1, missed: [], unrelated: [], extra: ["Pão"] });
});
