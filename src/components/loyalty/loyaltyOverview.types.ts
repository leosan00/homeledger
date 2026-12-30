/** The /api/loyalty/overview payload as the client receives it (dates as ISO strings). */
export type OverviewProgram = {
  id: string;
  name: string;
  type: string;
  color: string;
  referenceMinPer1kBrl: number | null;
  referenceMaxPer1kBrl: number | null;
  balance: number;
  estimatedThisMonth: number;
  currentLotsPoints: number;
  currentLotsCostBrl: number;
  avgRedeemValuePer1k: number | null;
};

export type OverviewCardAccrual = {
  cardId: string;
  cardName: string;
  programId: string;
  pointsPerDollar: number;
  spendBrl: number;
  points: number;
};

export type OverviewRecent =
  | {
      id: string;
      kind: "REDEEM";
      programId: string;
      description: string | null;
      date: string;
      points: number;
    }
  | {
      id: string;
      kind: "TRANSFER";
      fromProgramId: string;
      toProgramId: string;
      description: string | null;
      date: string;
      points: number;
    };

export type OverviewTransfer = {
  id: string;
  fromProgramId: string;
  toProgramId: string;
  pointsSent: number;
  pointsReceived: number;
  transferDate: string;
  description: string | null;
};

export type LoyaltyOverviewData = {
  year: number;
  month: number;
  usdBrlRate: number;
  estimatedTotal: number;
  programs: OverviewProgram[];
  cardAccrual: OverviewCardAccrual[];
  expiry: { programId: string; date: string; points: number } | null;
  recent: OverviewRecent[];
  transfers: OverviewTransfer[];
};
