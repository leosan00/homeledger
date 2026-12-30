import {
  daysUntil,
  formatSignedPoints,
  longDateLabel,
  monthLabel,
  pointsReceivedWithBonus,
  pointsUnit,
  quickTransferAmounts,
  shortMonthLabel,
  transferBonusPercent,
} from "@/components/loyalty/loyaltyScreen";

const plain = (s: string) => s.replace(/\u00a0/g, " ");

describe("loyaltyScreen", () => {
  it("signs points with plus or a real minus", () => {
    expect(plain(formatSignedPoints(3412))).toBe("+ 3.412");
    expect(plain(formatSignedPoints(-68000))).toBe("− 68.000");
  });

  it("calls airline balances miles and the rest points", () => {
    expect(pointsUnit("AIRLINE")).toBe("milhas");
    expect(pointsUnit("BANK")).toBe("pontos");
  });

  it("labels months and dates in Portuguese", () => {
    expect(monthLabel(2026, 12)).toBe("Dezembro 2026");
    expect(shortMonthLabel("2026-03-10T00:00:00.000Z")).toBe("mar 2026");
    expect(longDateLabel("2027-03-31T00:00:00.000Z")).toBe("31 mar 2027");
  });

  it("counts calendar days until a date", () => {
    expect(daysUntil("2027-03-31T00:00:00.000Z", new Date(2026, 11, 19, 22, 0))).toBe(102);
  });

  it("offers round transfer amounts below the balance plus the whole balance", () => {
    expect(quickTransferAmounts(48320).map((a) => a.points)).toEqual([10000, 20000, 30000, 48320]);
    expect(quickTransferAmounts(15000).map((a) => plain(a.label))).toEqual([
      "10.000",
      "Tudo · 15.000",
    ]);
    expect(quickTransferAmounts(0)).toEqual([]);
  });

  it("adds the promotion bonus to the points received", () => {
    expect(pointsReceivedWithBonus(20000, 80)).toBe(36000);
    expect(pointsReceivedWithBonus(20000, 0)).toBe(20000);
    expect(pointsReceivedWithBonus(0, 80)).toBe(0);
  });

  it("derives the bonus percent of a transfer", () => {
    expect(transferBonusPercent(20000, 36000)).toBe("80%");
    expect(transferBonusPercent(10000, 10000)).toBe("0%");
    expect(transferBonusPercent(0, 100)).toBe("0%");
  });
});
