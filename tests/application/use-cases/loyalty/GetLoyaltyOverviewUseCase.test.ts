import { getLoyaltyOverviewUseCase } from "../../../../src/application/use-cases/loyalty/GetLoyaltyOverviewUseCase";
import type { LoyaltyTransactionRecord } from "../../../../src/domain/entities/LoyaltyTransaction";
import type { LoyaltyTransferRecord } from "../../../../src/domain/entities/LoyaltyTransfer";

function makeTx(
  overrides: Partial<LoyaltyTransactionRecord> &
    Pick<LoyaltyTransactionRecord, "id" | "programId" | "type" | "points">,
): LoyaltyTransactionRecord {
  return {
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

const programs = [
  { id: "smiles", name: "Smiles", type: "AIRLINE", color: "#b45309" },
  { id: "livelo", name: "Livelo", type: "BANK", color: "#a3216f" },
].map((p) => ({
  ...p,
  referenceMinPer1kBrl: null,
  referenceMaxPer1kBrl: null,
  createdAt: new Date(),
  updatedAt: new Date(),
}));

const cards = [
  { id: "nubank", name: "Nubank", loyaltyProgramId: "smiles", pointsPerDollar: 1 },
  { id: "xp", name: "XP", loyaltyProgramId: "livelo", pointsPerDollar: 2 },
  { id: "plain", name: "Sem pontos", loyaltyProgramId: null, pointsPerDollar: null },
];

const transactions: Record<string, LoyaltyTransactionRecord[]> = {
  smiles: [
    makeTx({ id: "s1", programId: "smiles", type: "EARN", points: 100000 }),
    makeTx({
      id: "s2",
      programId: "smiles",
      type: "REDEEM",
      points: 68000,
      valueBrl: 2000,
      description: "São Paulo → Lisboa",
      date: new Date("2026-03-10T00:00:00Z"),
    }),
  ],
  livelo: [
    makeTx({
      id: "l1",
      programId: "livelo",
      type: "EARN",
      points: 8000,
      expiresAt: new Date("2027-03-31T00:00:00Z"),
    }),
  ],
};

const transfers: LoyaltyTransferRecord[] = [
  {
    id: "t1",
    fromProgramId: "livelo",
    toProgramId: "smiles",
    pointsSent: 1000,
    pointsReceived: 1000,
    costBrl: null,
    transferDate: new Date("2026-09-12T00:00:00Z"),
    personId: "ana",
    description: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

function setup() {
  const repos = {
    loyaltyProgram: { findAll: jest.fn().mockResolvedValue(programs) },
    loyaltyTransaction: {
      findByProgramId: jest.fn(async (id: string) => transactions[id] ?? []),
      findByProgramIdAndPersonId: jest.fn(async (id: string) => transactions[id] ?? []),
    },
    loyaltyTransfer: { findAll: jest.fn().mockResolvedValue(transfers) },
    creditCard: { findAll: jest.fn().mockResolvedValue(cards) },
    creditCardPurchase: {
      findAllInstallmentsByMonth: jest
        .fn()
        .mockResolvedValue([{ creditCardPurchaseId: "p1", personId: "ana", amount: 5500 }]),
      findAllPurchasesWithInstallments: jest.fn().mockResolvedValue([
        {
          id: "p1",
          creditCardId: "nubank",
          description: "Mercado",
          categoryId: null,
          numberOfInstallments: 1,
          purchaseDate: new Date("2026-12-05T00:00:00Z"),
        },
      ]),
    },
    creditCardRefund: { findByMonth: jest.fn().mockResolvedValue([]) },
  };
  return repos as unknown as Parameters<typeof getLoyaltyOverviewUseCase>[1];
}

const input = { year: 2026, month: 12, today: new Date("2026-12-20T12:00:00Z"), usdBrlRate: 5.5 };

describe("getLoyaltyOverviewUseCase", () => {
  it("estimates each linked card's points from this month's bill", async () => {
    const overview = await getLoyaltyOverviewUseCase(input, setup());

    expect(overview.cardAccrual).toEqual([
      {
        cardId: "nubank",
        cardName: "Nubank",
        programId: "smiles",
        pointsPerDollar: 1,
        spendBrl: 5500,
        points: 1000,
      },
      {
        cardId: "xp",
        cardName: "XP",
        programId: "livelo",
        pointsPerDollar: 2,
        spendBrl: 0,
        points: 0,
      },
    ]);
    expect(overview.estimatedTotal).toBe(1000);
    expect(overview.usdBrlRate).toBe(5.5);
  });

  it("gives each program its balance and this month's estimate", async () => {
    const overview = await getLoyaltyOverviewUseCase(input, setup());

    expect(overview.programs.map((p) => [p.id, p.balance, p.estimatedThisMonth])).toEqual([
      ["smiles", 32000, 1000],
      ["livelo", 8000, 0],
    ]);
  });

  it("reports the soonest expiry across programs", async () => {
    const overview = await getLoyaltyOverviewUseCase(input, setup());

    expect(overview.expiry).toEqual({
      programId: "livelo",
      date: new Date("2027-03-31T00:00:00Z"),
      points: 8000,
    });
  });

  it("lists recent redemptions only, since transfers have their own history", async () => {
    const overview = await getLoyaltyOverviewUseCase(input, setup());

    expect(overview.recent.map((r) => r.id)).toEqual(["s2"]);
  });

  it("returns the transfer history, newest first", async () => {
    const overview = await getLoyaltyOverviewUseCase(input, setup());

    expect(overview.transfers.map((t) => t.id)).toEqual(["t1"]);
  });

  it("scopes transactions and transfers to the selected person", async () => {
    const repos = setup();
    const overview = await getLoyaltyOverviewUseCase({ ...input, personId: "bia" }, repos);

    expect(repos.loyaltyTransaction.findByProgramIdAndPersonId).toHaveBeenCalledWith(
      "smiles",
      "bia",
    );
    expect(overview.recent.map((r) => r.id)).toEqual(["s2"]);
    expect(overview.transfers).toEqual([]);
    expect(overview.cardAccrual[0].spendBrl).toBe(0);
  });
});
