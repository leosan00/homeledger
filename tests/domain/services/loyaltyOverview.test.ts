import type { LoyaltyTransactionRecord } from "../../../src/domain/entities/LoyaltyTransaction";
import type { LoyaltyTransferRecord } from "../../../src/domain/entities/LoyaltyTransfer";
import {
  DEFAULT_USD_BRL_RATE,
  estimateCardPoints,
  nearestExpiry,
  recentRedemptions,
} from "../../../src/domain/services/loyaltyOverview";

function makeTx(
  overrides: Partial<LoyaltyTransactionRecord> & Pick<LoyaltyTransactionRecord, "type" | "points">,
): LoyaltyTransactionRecord {
  return {
    id: `tx-${overrides.type}-${overrides.points}-${overrides.date?.toISOString() ?? ""}`,
    programId: "livelo",
    personId: null,
    transferId: null,
    description: null,
    expiresAt: null,
    costBrl: null,
    valueBrl: null,
    date: new Date("2026-01-01T00:00:00Z"),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function makeTransfer(overrides: Partial<LoyaltyTransferRecord> = {}): LoyaltyTransferRecord {
  return {
    id: "transfer-1",
    fromProgramId: "livelo",
    toProgramId: "smiles",
    pointsSent: 20000,
    pointsReceived: 36000,
    costBrl: null,
    transferDate: new Date("2026-09-12T00:00:00Z"),
    personId: null,
    description: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe("estimateCardPoints", () => {
  it("converts the BRL spend to dollars at the given rate and applies the card's rate", () => {
    expect(estimateCardPoints(5500, 2, 5.5)).toBe(2000);
  });

  it("rounds down to whole points", () => {
    expect(estimateCardPoints(100, 1, 5.5)).toBe(18);
  });

  it("is zero when nothing was spent or the spend is a net refund", () => {
    expect(estimateCardPoints(0, 2, 5.5)).toBe(0);
    expect(estimateCardPoints(-300, 2, 5.5)).toBe(0);
  });

  it("is zero for an invalid dollar rate", () => {
    expect(estimateCardPoints(1000, 2, 0)).toBe(0);
  });

  it("defaults the dollar rate to R$ 5,50", () => {
    expect(DEFAULT_USD_BRL_RATE).toBe(5.5);
  });
});

describe("nearestExpiry", () => {
  const today = new Date("2026-12-20T12:00:00Z");

  it("returns the soonest future expiry date and the points that expire on it", () => {
    const txs = [
      makeTx({ type: "EARN", points: 5000, expiresAt: new Date("2027-03-31T00:00:00Z") }),
      makeTx({ type: "BONUS", points: 3000, expiresAt: new Date("2027-03-31T00:00:00Z") }),
      makeTx({ type: "EARN", points: 9000, expiresAt: new Date("2027-05-10T00:00:00Z") }),
    ];
    expect(nearestExpiry(txs, 48320, today)).toEqual({
      date: new Date("2027-03-31T00:00:00Z"),
      points: 8000,
    });
  });

  it("ignores dates already past and dates beyond the window", () => {
    const txs = [
      makeTx({ type: "EARN", points: 1000, expiresAt: new Date("2026-12-01T00:00:00Z") }),
      makeTx({ type: "EARN", points: 2000, expiresAt: new Date("2027-08-01T00:00:00Z") }),
    ];
    expect(nearestExpiry(txs, 3000, today)).toBeNull();
  });

  it("ignores outflows that carry an expiry date", () => {
    const txs = [
      makeTx({ type: "REDEEM", points: 1000, expiresAt: new Date("2027-01-10T00:00:00Z") }),
    ];
    expect(nearestExpiry(txs, 5000, today)).toBeNull();
  });

  it("never reports more points than the program's balance", () => {
    const txs = [
      makeTx({ type: "EARN", points: 8000, expiresAt: new Date("2027-02-01T00:00:00Z") }),
    ];
    expect(nearestExpiry(txs, 2500, today)?.points).toBe(2500);
  });

  it("is null when the balance is empty", () => {
    const txs = [
      makeTx({ type: "EARN", points: 8000, expiresAt: new Date("2027-02-01T00:00:00Z") }),
    ];
    expect(nearestExpiry(txs, 0, today)).toBeNull();
  });
});

describe("recentRedemptions", () => {
  it("lists redemptions and transfers, newest first, up to the limit", () => {
    const txs = [
      makeTx({
        id: "r1",
        programId: "smiles",
        type: "REDEEM",
        points: 68000,
        description: "São Paulo → Lisboa",
        date: new Date("2026-03-10T00:00:00Z"),
      }),
      makeTx({ id: "e1", type: "EARN", points: 5000, date: new Date("2026-11-01T00:00:00Z") }),
    ];
    const transfers = [makeTransfer()];

    expect(recentRedemptions(txs, transfers, 5)).toEqual([
      {
        id: "transfer-1",
        kind: "TRANSFER",
        fromProgramId: "livelo",
        toProgramId: "smiles",
        description: null,
        date: new Date("2026-09-12T00:00:00Z"),
        points: 36000,
      },
      {
        id: "r1",
        kind: "REDEEM",
        programId: "smiles",
        description: "São Paulo → Lisboa",
        date: new Date("2026-03-10T00:00:00Z"),
        points: -68000,
      },
    ]);
  });

  it("keeps only the newest entries", () => {
    const txs = [1, 2, 3].map((m) =>
      makeTx({
        id: `r${m}`,
        type: "REDEEM",
        points: 1000,
        date: new Date(`2026-0${m}-01T00:00:00Z`),
      }),
    );
    expect(recentRedemptions(txs, [], 2).map((r) => r.id)).toEqual(["r3", "r2"]);
  });
});
