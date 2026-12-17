import type { SearchRow } from "../../../src/domain/services/ExpenseSearch";
import { applyPicks, candidateKeys, rowKey } from "../../../src/domain/services/RowPicking";

const row = (description: string, matchesAll = false, categoryId: string | null = "c") =>
  ({ description, categoryId, matchesAll, amount: 1 }) as SearchRow;

describe("candidateKeys", () => {
  it("lists each description and category once", () => {
    const rows = [row("Jogo"), row("Jogo"), row("Jogo", false, "d")];

    expect(candidateKeys(rows, [])).toEqual([rowKey(rows[0]), rowKey(rows[2])]);
  });

  it("puts word matches first, then the closest in meaning", () => {
    const rows = [row("longe"), row("perto"), row("palavra")];

    expect(candidateKeys(rows, ["perto", "longe"])).toEqual(
      [row("palavra"), row("perto"), row("longe")].map(rowKey),
    );
  });

  it("stops at 40", () => {
    const rows = Array.from({ length: 50 }, (_, i) => row(`item ${i}`));

    expect(candidateKeys(rows, [])).toHaveLength(40);
  });
});

describe("applyPicks", () => {
  it("ticks the picked rows and unticks the other judged ones", () => {
    const rows = [row("a", true), row("b"), row("c", true)];
    const judged = new Set([rowKey(rows[0]), rowKey(rows[1])]);
    const picked = new Set([rowKey(rows[1])]);

    expect(applyPicks(rows, judged, picked).map((r) => r.matchesAll)).toEqual([false, true, true]);
  });
});
