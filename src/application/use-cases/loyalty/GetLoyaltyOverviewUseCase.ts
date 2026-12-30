import type { LoyaltyProgramType } from "../../../domain/entities/LoyaltyProgram";
import type { ICreditCardPurchaseRepository } from "../../../domain/repositories/ICreditCardPurchaseRepository";
import type { ICreditCardRefundRepository } from "../../../domain/repositories/ICreditCardRefundRepository";
import type { ICreditCardRepository } from "../../../domain/repositories/ICreditCardRepository";
import type { ILoyaltyProgramRepository } from "../../../domain/repositories/ILoyaltyProgramRepository";
import type {
  ILoyaltyTransactionRepository,
  LoyaltyTransactionRecord,
} from "../../../domain/repositories/ILoyaltyTransactionRepository";
import type {
  ILoyaltyTransferRepository,
  LoyaltyTransferRecord,
} from "../../../domain/repositories/ILoyaltyTransferRepository";
import { computeLoyaltyFifo } from "../../../domain/services/LoyaltyFifo";
import {
  estimateCardPoints,
  nearestExpiry,
  type RecentRedemption,
  recentRedemptions,
} from "../../../domain/services/loyaltyOverview";
import { getCreditCardBillUseCase } from "../GetCreditCardBillUseCase";

const RECENT_LIMIT = 5;

export type LoyaltyOverviewProgram = {
  id: string;
  name: string;
  type: LoyaltyProgramType;
  color: string;
  referenceMinPer1kBrl: number | null;
  referenceMaxPer1kBrl: number | null;
  balance: number;
  /** Points the linked cards are expected to earn on this month's bill. */
  estimatedThisMonth: number;
  currentLotsPoints: number;
  currentLotsCostBrl: number;
  avgRedeemValuePer1k: number | null;
};

export type LoyaltyCardAccrual = {
  cardId: string;
  cardName: string;
  programId: string;
  pointsPerDollar: number;
  spendBrl: number;
  points: number;
};

export type LoyaltyOverview = {
  year: number;
  month: number;
  usdBrlRate: number;
  estimatedTotal: number;
  programs: LoyaltyOverviewProgram[];
  cardAccrual: LoyaltyCardAccrual[];
  expiry: { programId: string; date: Date; points: number } | null;
  recent: RecentRedemption[];
  /** Every transfer between programs, newest first. */
  transfers: LoyaltyTransferRecord[];
};

type Input = {
  year: number;
  month: number;
  today: Date;
  usdBrlRate: number;
  personId?: string;
};

type Repositories = {
  loyaltyProgram: ILoyaltyProgramRepository;
  loyaltyTransaction: ILoyaltyTransactionRepository;
  loyaltyTransfer: ILoyaltyTransferRepository;
  creditCard: ICreditCardRepository;
  creditCardPurchase: ICreditCardPurchaseRepository;
  creditCardRefund: ICreditCardRefundRepository;
};

/** Everything the Milhas screen shows: balances, this month's card estimate, expiry, activity. */
export async function getLoyaltyOverviewUseCase(
  input: Input,
  repos: Repositories,
): Promise<LoyaltyOverview> {
  const { year, month, today, usdBrlRate, personId } = input;
  const [programs, cards, bill, transfers] = await Promise.all([
    repos.loyaltyProgram.findAll(),
    repos.creditCard.findAll(),
    getCreditCardBillUseCase(
      { year, month, personId },
      repos.creditCard,
      repos.creditCardPurchase,
      repos.creditCardRefund,
    ),
    repos.loyaltyTransfer.findAll(),
  ]);

  const transactionsByProgram = new Map<string, LoyaltyTransactionRecord[]>(
    await Promise.all(
      programs.map(
        async (p) =>
          [
            p.id,
            personId
              ? await repos.loyaltyTransaction.findByProgramIdAndPersonId(p.id, personId)
              : await repos.loyaltyTransaction.findByProgramId(p.id),
          ] as const,
      ),
    ),
  );

  const programIds = new Set(programs.map((p) => p.id));
  const spendByCard = new Map(bill.map((entry) => [entry.card.id, entry.total]));
  const cardAccrual: LoyaltyCardAccrual[] = cards.flatMap((card) => {
    if (!card.loyaltyProgramId || card.pointsPerDollar == null) return [];
    if (!programIds.has(card.loyaltyProgramId)) return [];
    const spendBrl = spendByCard.get(card.id) ?? 0;
    return [
      {
        cardId: card.id,
        cardName: card.name,
        programId: card.loyaltyProgramId,
        pointsPerDollar: card.pointsPerDollar,
        spendBrl,
        points: estimateCardPoints(spendBrl, card.pointsPerDollar, usdBrlRate),
      },
    ];
  });

  let expiry: LoyaltyOverview["expiry"] = null;
  const overviewPrograms = programs.map((p): LoyaltyOverviewProgram => {
    const transactions = transactionsByProgram.get(p.id) ?? [];
    const { summary } = computeLoyaltyFifo(transactions);
    const next = nearestExpiry(transactions, summary.currentBalance, today);
    if (next && (!expiry || next.date < expiry.date)) expiry = { programId: p.id, ...next };
    return {
      id: p.id,
      name: p.name,
      type: p.type,
      color: p.color,
      referenceMinPer1kBrl: p.referenceMinPer1kBrl,
      referenceMaxPer1kBrl: p.referenceMaxPer1kBrl,
      balance: summary.currentBalance,
      estimatedThisMonth: cardAccrual
        .filter((c) => c.programId === p.id)
        .reduce((sum, c) => sum + c.points, 0),
      currentLotsPoints: summary.currentLotsPoints,
      currentLotsCostBrl: summary.currentLotsCostBrl,
      avgRedeemValuePer1k: summary.avgRedeemValuePer1k,
    };
  });

  const scopedTransfers = personId ? transfers.filter((t) => t.personId === personId) : transfers;
  const allTransactions = Array.from(transactionsByProgram.values()).flat();

  return {
    year,
    month,
    usdBrlRate,
    estimatedTotal: cardAccrual.reduce((sum, c) => sum + c.points, 0),
    programs: overviewPrograms,
    cardAccrual,
    expiry,
    recent: recentRedemptions(allTransactions, [], RECENT_LIMIT),
    transfers: [...scopedTransfers].sort(
      (a, b) => b.transferDate.getTime() - a.transferDate.getTime(),
    ),
  };
}
