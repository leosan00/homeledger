import { legacyClosureColumns } from "../../../src/infrastructure/repositories/PrismaCreditCardRepository";

describe("legacyClosureColumns", () => {
  it("keeps the previous release's columns coherent for a card with a closing day", () => {
    expect(legacyClosureColumns(10)).toEqual({ closureType: "FIXED", fixedClosureDay: 10 });
  });

  it("marks a card without a closing day as variable for the previous release", () => {
    expect(legacyClosureColumns(null)).toEqual({ closureType: "VARIABLE", fixedClosureDay: null });
  });
});
