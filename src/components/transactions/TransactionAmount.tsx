"use client";

import { usePrivacy } from "@/components/layout/PrivacyProvider";
import { maskCurrency } from "@/lib/maskCurrency";
import { formatBRL, MINUS } from "@/lib/money";

type TransactionAmountProps = {
  type: string;
  amount: number;
};

const STYLE: Record<string, { sign: string; className: string }> = {
  INVESTMENT: { sign: "", className: "text-violet-600" },
  EXPENSE: { sign: `${MINUS} `, className: "text-expense" },
  INCOME: { sign: "+ ", className: "text-income" },
};

export function TransactionAmount({ type, amount }: TransactionAmountProps) {
  const { hidden } = usePrivacy();
  const style = STYLE[type] ?? { sign: "", className: "" };

  return (
    <span className={`inline-flex items-center tabular-nums whitespace-pre ${style.className}`}>
      {style.sign && <span data-testid="amount-sign">{style.sign}</span>}
      <span>{maskCurrency(formatBRL(Math.abs(amount)), hidden)}</span>
    </span>
  );
}
