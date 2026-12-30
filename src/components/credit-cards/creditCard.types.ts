import type { BillCardRules } from "./BillView.types";

/** A credit card as GET /api/credit-cards returns it. */
export type CreditCardItem = BillCardRules & {
  id: string;
  name: string;
  color: string;
  loyaltyProgramId: string | null;
  pointsPerDollar: number | null;
};

export type LoyaltyProgramOption = { id: string; name: string };

/** Card face colors: deep tones that keep white text readable in both themes. */
export const CARD_COLORS = [
  { value: "#0b6544", label: "Verde" },
  { value: "#6b2fa8", label: "Roxo" },
  { value: "#1d4f91", label: "Azul" },
  { value: "#0f6b75", label: "Petróleo" },
  { value: "#a3262a", label: "Vermelho" },
  { value: "#b4530f", label: "Laranja" },
  { value: "#7a5c12", label: "Dourado" },
  { value: "#262626", label: "Grafite" },
] as const;
