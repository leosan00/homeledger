/** Formatting helpers for the Milhas screen. Dates arrive as ISO strings from the API. */

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3).toLowerCase());

const QUICK_AMOUNTS = [10000, 20000, 30000];

const DAY_MS = 24 * 60 * 60 * 1000;

export function formatPoints(points: number): string {
  return points.toLocaleString("pt-BR");
}

/** "+ 3.412" / "− 68.000", with a real minus sign. */
export function formatSignedPoints(points: number): string {
  return `${points < 0 ? "−" : "+"} ${formatPoints(Math.abs(points))}`;
}

/** Airlines count miles; banks, hotels and the rest count points. */
export function pointsUnit(type: string): string {
  return type === "AIRLINE" ? "milhas" : "pontos";
}

export function monthLabel(year: number, month: number): string {
  return `${MONTHS[month - 1]} ${year}`;
}

/** "mar 2026" */
export function shortMonthLabel(iso: string): string {
  const d = new Date(iso);
  return `${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "31 mar 2027" */
export function longDateLabel(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Whole days from today (local calendar day) until an ISO date (UTC calendar day). */
export function daysUntil(iso: string, today: Date): number {
  const target = Date.parse(iso.slice(0, 10));
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - start) / DAY_MS);
}

/** Shortcut amounts for a transfer: the round ones the balance covers, then the whole balance. */
export function quickTransferAmounts(balance: number): { label: string; points: number }[] {
  if (balance <= 0) return [];
  const round = QUICK_AMOUNTS.filter((p) => p < balance).map((p) => ({
    label: formatPoints(p),
    points: p,
  }));
  return [...round, { label: `Tudo · ${formatPoints(balance)}`, points: balance }];
}

export function pointsReceivedWithBonus(pointsSent: number, bonusPercent: number): number {
  if (!(pointsSent > 0)) return 0;
  return Math.round(pointsSent * (1 + (bonusPercent > 0 ? bonusPercent : 0) / 100));
}

/** "80%": how much a transfer added on top of the points sent. */
export function transferBonusPercent(pointsSent: number, pointsReceived: number): string {
  if (pointsSent <= 0) return "0%";
  return `${Math.round((pointsReceived / pointsSent - 1) * 100)}%`;
}
