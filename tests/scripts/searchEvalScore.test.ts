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
