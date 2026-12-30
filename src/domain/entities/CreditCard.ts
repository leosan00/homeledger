export const DEFAULT_CARD_COLOR = "#0b6544";

export interface CreditCardRecord {
  id: string;
  name: string;
  /** Day the bill usually closes. Informational only: the bill of each purchase is always picked. */
  closureDay: number | null;
  /** Day the bill is usually due. Informational only. */
  dueDayOfMonth: number | null;
  /** Color of the card face on the Cartões screen, `#rrggbb`. */
  color: string;
  loyaltyProgramId: string | null;
  /** Loyalty points earned per US$ spent, when the card earns points. */
  pointsPerDollar: number | null;
  createdAt: Date;
}

type CreateCreditCardInput = {
  id: string;
  name: string;
  closureDay?: number | null;
  dueDayOfMonth?: number | null;
  color?: string;
  loyaltyProgramId?: string | null;
  pointsPerDollar?: number | null;
};

function validateDay(field: string, day: number | null): void {
  if (day === null) return;
  if (!Number.isInteger(day) || day < 1 || day > 31) {
    throw new Error(`${field} must be between 1 and 31`);
  }
}

function normalizeColor(color: string | undefined): string {
  if (color === undefined) return DEFAULT_CARD_COLOR;
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw new Error("color must be a hex color like #0b6544");
  return color.toLowerCase();
}

function validateLoyalty(loyaltyProgramId: string | null, pointsPerDollar: number | null): void {
  if (pointsPerDollar === null) return;
  if (!loyaltyProgramId) throw new Error("pointsPerDollar requires a loyalty program");
  if (!(pointsPerDollar > 0)) throw new Error("pointsPerDollar must be greater than 0");
}

export function createCreditCard(input: CreateCreditCardInput): CreditCardRecord {
  const name = input.name.trim();
  if (!name) throw new Error("Name is required");

  const closureDay = input.closureDay ?? null;
  const dueDayOfMonth = input.dueDayOfMonth ?? null;
  validateDay("closureDay", closureDay);
  validateDay("dueDayOfMonth", dueDayOfMonth);
  const color = normalizeColor(input.color);
  const loyaltyProgramId = input.loyaltyProgramId || null;
  const pointsPerDollar = input.pointsPerDollar ?? null;
  validateLoyalty(loyaltyProgramId, pointsPerDollar);

  return {
    id: input.id,
    name,
    closureDay,
    dueDayOfMonth,
    color,
    loyaltyProgramId,
    pointsPerDollar,
    createdAt: new Date(),
  };
}
