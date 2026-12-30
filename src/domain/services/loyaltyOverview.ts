import type {
  LoyaltyTransactionRecord,
  LoyaltyTransactionType,
} from "../entities/LoyaltyTransaction";
import type { LoyaltyTransferRecord } from "../entities/LoyaltyTransfer";

/** Dollar rate used to estimate card points when none is configured (BRL per US$). */
export const DEFAULT_USD_BRL_RATE = 5.5;

/** How far ahead an expiry date is worth warning about. */
export const EXPIRY_WINDOW_DAYS = 180;

const DAY_MS = 24 * 60 * 60 * 1000;

const INFLOW_TYPES: LoyaltyTransactionType[] = ["PURCHASE", "EARN", "BONUS", "TRANSFER_IN"];

/**
 * Points a card is expected to earn on a BRL spend, given its points per US$ and a dollar rate.
 * An estimate: the bank's own conversion rate and rounding are not known.
 */
export function estimateCardPoints(
  spendBrl: number,
  pointsPerDollar: number,
  usdBrlRate: number,
): number {
  if (spendBrl <= 0 || usdBrlRate <= 0 || pointsPerDollar <= 0) return 0;
  return Math.floor((spendBrl / usdBrlRate) * pointsPerDollar);
}

function isInflow(tx: LoyaltyTransactionRecord): boolean {
  return INFLOW_TYPES.includes(tx.type) || (tx.type === "ADJUSTMENT" && tx.points > 0);
}

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * The soonest expiry date within the window and the points credited with it, capped at the
 * balance. Approximate: points already spent are not traced back to the entry they came from.
 */
export function nearestExpiry(
  transactions: LoyaltyTransactionRecord[],
  balance: number,
  today: Date,
  windowDays = EXPIRY_WINDOW_DAYS,
): { date: Date; points: number } | null {
  if (balance <= 0) return null;
  const start = dayKey(today);
  const end = dayKey(new Date(today.getTime() + windowDays * DAY_MS));

  const upcoming = transactions.filter(
    (tx): tx is LoyaltyTransactionRecord & { expiresAt: Date } => {
      if (!tx.expiresAt || !isInflow(tx)) return false;
      const key = dayKey(tx.expiresAt);
      return key >= start && key <= end;
    },
  );
  if (upcoming.length === 0) return null;

  const soonest = upcoming.reduce((min, tx) => (tx.expiresAt < min.expiresAt ? tx : min));
  const key = dayKey(soonest.expiresAt);
  const points = upcoming
    .filter((tx) => dayKey(tx.expiresAt) === key)
    .reduce((sum, tx) => sum + tx.points, 0);

  return { date: soonest.expiresAt, points: Math.min(points, balance) };
}

export type RecentRedemption =
  | {
      id: string;
      kind: "REDEEM";
      programId: string;
      description: string | null;
      date: Date;
      /** Negative: points that left the program. */
      points: number;
    }
  | {
      id: string;
      kind: "TRANSFER";
      fromProgramId: string;
      toProgramId: string;
      description: string | null;
      date: Date;
      /** Points received by the destination program. */
      points: number;
    };

/** Redemptions and transfers between programs, newest first. */
export function recentRedemptions(
  transactions: LoyaltyTransactionRecord[],
  transfers: LoyaltyTransferRecord[],
  limit: number,
): RecentRedemption[] {
  const redeems: RecentRedemption[] = transactions
    .filter((tx) => tx.type === "REDEEM")
    .map((tx) => ({
      id: tx.id,
      kind: "REDEEM",
      programId: tx.programId,
      description: tx.description,
      date: tx.date,
      points: -tx.points,
    }));
  const moves: RecentRedemption[] = transfers.map((t) => ({
    id: t.id,
    kind: "TRANSFER",
    fromProgramId: t.fromProgramId,
    toProgramId: t.toProgramId,
    description: t.description,
    date: t.transferDate,
    points: t.pointsReceived,
  }));

  return [...redeems, ...moves].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, limit);
}
