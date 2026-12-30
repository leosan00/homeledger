const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Typographic minus (U+2212): same width as "+", reads as a sign rather than a hyphen. */
export const MINUS = "−";

export function formatBRL(amount: number): string {
  return BRL.format(amount);
}

export type AmountKind = "income" | "expense" | "balance";

/**
 * Formats an amount with an explicit sign so income and expense never rely on color alone:
 * income always gets "+", expenses always "−" (whatever the stored sign), and a balance is
 * signed by its own value.
 */
export function formatSignedBRL(amount: number, kind: AmountKind): string {
  const abs = formatBRL(Math.abs(amount));
  if (kind === "income") return `+ ${abs}`;
  if (kind === "expense") return `${MINUS} ${abs}`;
  return amount < 0 ? `${MINUS} ${abs}` : abs;
}

/** Value in thousands with one decimal ("5,5"), for chart labels with a stated unit. */
export function formatThousands(amount: number): string {
  const value = (Math.abs(amount) / 1000).toFixed(1).replace(".", ",");
  return amount < 0 ? `${MINUS}${value}` : value;
}
