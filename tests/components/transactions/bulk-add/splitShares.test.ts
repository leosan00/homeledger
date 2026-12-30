import {
  addSplit,
  removeSplit,
  setSplitShare,
  splitRemainingCents,
  startSplit,
  validateSplit,
} from "@/components/transactions/bulk-add/splitShares";
import { type BulkRow, createEmptyRow } from "@/components/transactions/bulk-add/types";

const felipe = { id: "p1", name: "Felipe" };
const ana = { id: "p2", name: "Ana" };
const bia = { id: "p3", name: "Bia" };

function row(patch: Partial<BulkRow> = {}): BulkRow {
  return {
    ...createEmptyRow({ personId: "p1", date: "2026-08-17", payment: "card:card-1" }),
    amount: "100,01",
    ...patch,
  };
}

const shares = (patch: Partial<BulkRow>) => patch.splits?.map((s) => [s.personId, s.amount]);
const split = (patch: Partial<BulkRow> = {}) => {
  const base = row(patch);
  return { ...base, ...startSplit(base, [felipe, ana]) };
};

describe("startSplit", () => {
  it("halves with the only other person, the odd cent going to the last", () => {
    expect(shares(startSplit(row(), [felipe, ana]))).toEqual([
      ["p1", "50,00"],
      ["p2", "50,01"],
    ]);
  });

  it("starts with the row's person when there are several others", () => {
    expect(shares(startSplit(row(), [felipe, ana, bia]))).toEqual([["p1", "100,01"]]);
  });

  it("starts empty when the row has no person", () => {
    expect(startSplit(row({ personId: "" }), [felipe, ana]).splits).toEqual([]);
  });
});

describe("editing shares", () => {
  it("keeps a typed share and gives the rest to the others", () => {
    expect(shares(setSplitShare(split(), 0, "30,00"))).toEqual([
      ["p1", "30,00"],
      ["p2", "70,01"],
    ]);
  });

  it("adds and removes people, sharing again", () => {
    const three = { ...split(), ...addSplit(split(), "p3") };
    expect(shares(three)).toEqual([
      ["p1", "33,33"],
      ["p2", "33,33"],
      ["p3", "33,35"],
    ]);
    expect(shares(removeSplit(three, 2))).toEqual([
      ["p1", "50,00"],
      ["p2", "50,01"],
    ]);
  });
});

describe("validateSplit", () => {
  it("accepts shares that add up to the total", () => {
    expect(validateSplit(split())).toBeNull();
    expect(splitRemainingCents(split())).toBe(0);
  });

  it("needs two people", () => {
    expect(validateSplit(row({ splits: [] }))).toBe("Selecione ao menos 2 pessoas para dividir.");
  });

  it("needs every share above zero", () => {
    expect(validateSplit({ ...split(), ...setSplitShare(split(), 0, "0,00") })).toBe(
      "Cada pessoa precisa de um valor maior que zero.",
    );
  });

  it("needs the shares to add up", () => {
    const first = { ...split(), ...setSplitShare(split(), 0, "30,00") };
    const both = { ...first, ...setSplitShare(first, 1, "30,00") };
    expect(validateSplit(both)).toBe("A soma das partes precisa ser igual ao valor total.");
  });
});
