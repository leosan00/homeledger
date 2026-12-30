"use client";

import { usePrivacy } from "@/components/layout/PrivacyProvider";
import { maskCurrency } from "@/lib/maskCurrency";
import { type AmountKind, formatBRL, formatSignedBRL } from "@/lib/money";

/** Money formatters that honor privacy mode (amounts become a fixed mask). */
export function useMoney() {
  const { hidden } = usePrivacy();
  return {
    hidden,
    brl: (amount: number) => maskCurrency(formatBRL(amount), hidden),
    signed: (amount: number, kind: AmountKind) =>
      maskCurrency(formatSignedBRL(amount, kind), hidden),
  };
}
