/**
 * @jest-environment jsdom
 */

import { render, screen, within } from "@testing-library/react";
import { PrivacyProvider } from "@/components/layout/PrivacyProvider";
import { MonthSummary } from "@/components/transactions/ledger/TransactionsHeader";

function balanceCard(balance: number) {
  render(
    <PrivacyProvider>
      <MonthSummary totals={{ income: 0, expenses: 0, balance }} />
    </PrivacyProvider>,
  );
  const card = within(screen.getByRole("region", { name: "Resumo do mês" }))
    .getByText("Saldo")
    .closest("[data-summary-card]") as HTMLElement;
  return card.querySelector("[data-summary-value]") as HTMLElement;
}

describe("MonthSummary", () => {
  it("shows a negative balance in red", () => {
    expect(balanceCard(-120)).toHaveClass("text-destructive");
  });

  it("keeps a zero or positive balance in the text color", () => {
    expect(balanceCard(0)).not.toHaveClass("text-destructive");
  });
});
