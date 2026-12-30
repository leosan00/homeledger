import { DEFAULT_USD_BRL_RATE } from "../../../domain/services/loyaltyOverview";

/** Dollar rate for card point estimates: `USD_BRL_RATE` when it is a positive number. */
export function resolveUsdBrlRate(raw: string | undefined): number {
  const rate = Number(raw?.replace(",", "."));
  return raw && Number.isFinite(rate) && rate > 0 ? rate : DEFAULT_USD_BRL_RATE;
}
