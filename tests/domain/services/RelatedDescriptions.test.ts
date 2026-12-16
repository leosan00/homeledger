import {
  closestDescriptions,
  descriptionText,
  queryText,
} from "../../../src/domain/services/RelatedDescriptions";

it("labels both sides as expenses", () => {
  expect([queryText("jogos"), descriptionText("GTA 6")]).toEqual([
    "despesa com jogos",
    "despesa: GTA 6",
  ]);
});

it("returns the closest descriptions first, by direction and not by length", () => {
  const vectors = [
    [0, 5],
    [9, 1],
    [1, 1],
  ];

  expect(closestDescriptions([1, 0], ["longe", "perto", "meio"], vectors, 2)).toEqual([
    "perto",
    "meio",
  ]);
});
