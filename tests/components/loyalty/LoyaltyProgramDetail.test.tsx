/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { LoyaltyProgramDetail } from "@/components/loyalty/LoyaltyProgramDetail";
import type { Transaction } from "@/components/loyalty/loyaltyFormat";

// jsdom has no window.scrollTo, which the dialog scroll lock calls on cleanup.
jest.mock("@/lib/scroll-lock", () => ({ lockBodyScroll: () => () => {} }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: jest.fn() }) }));
jest.mock("@/components/loyalty/AddTransactionSheet", () => ({
  AddTransactionSheet: () => <div data-testid="add-modal" />,
}));
jest.mock("@/components/loyalty/EditTransactionModal", () => ({
  EditTransactionModal: ({ tx }: { tx: Transaction }) => (
    <div data-testid="edit-modal" data-tx-id={tx.id} />
  ),
}));

const program = {
  id: "p1",
  name: "Smiles",
  type: "AIRLINE",
  color: "#f60",
  referenceMinPer1kBrl: null,
  referenceMaxPer1kBrl: null,
};

const summary = {
  currentBalance: 1000,
  totalInvested: 100,
  avgCostPer1kPoints: 25,
  totalValueRedeemed: 0,
  totalExpired: 0,
  overallRoi: null,
  currentLotsPoints: 1000,
  currentLotsCostBrl: 25,
  avgRedeemValuePer1k: null,
};

function tx(overrides: Partial<Transaction>): Transaction {
  return {
    id: "t1",
    type: "PURCHASE",
    points: 4000,
    date: "2026-03-10T12:00:00.000Z",
    description: null,
    expiresAt: null,
    costBrl: null,
    valueBrl: null,
    transferId: null,
    personId: null,
    ...overrides,
  };
}

const transactions: Transaction[] = [
  tx({
    id: "t-old",
    type: "PURCHASE",
    points: 4000,
    costBrl: 100,
    date: "2026-01-05T12:00:00.000Z",
    description: "Compra antiga",
    expiresAt: "2027-01-05T12:00:00.000Z",
  }),
  tx({
    id: "t-new",
    type: "REDEEM",
    points: 2000,
    date: "2026-03-10T12:00:00.000Z",
    description: "Resgate recente",
    fifoData: { costBrl: 50, costPer1kPoints: 25, roi: 12.5 },
  }),
];

function renderDetail(list: Transaction[] = transactions) {
  render(<LoyaltyProgramDetail program={program} report={{ summary, transactions: list }} />);
  return screen.getByTestId("loyalty-transaction-cards");
}

function renderEmptyDetail() {
  render(<LoyaltyProgramDetail program={program} report={{ summary, transactions: [] }} />);
}

describe("LoyaltyProgramDetail mobile transaction list", () => {
  it("renders one card per transaction with type, points and description", () => {
    const cards = renderDetail();

    expect(within(cards).getByText(/Compra antiga/)).toBeInTheDocument();
    expect(within(cards).getByText("Resgate recente")).toBeInTheDocument();
    expect(within(cards).getByText("Compra")).toBeInTheDocument();
    expect(within(cards).getByText("Resgate")).toBeInTheDocument();
    expect(within(cards).getByText("+4.000")).toBeInTheDocument();
    expect(within(cards).getByText("-2.000")).toBeInTheDocument();
    expect(within(cards).getByText("12.5%")).toBeInTheDocument();
  });

  it("lists newest first and reverses with the direction toggle", () => {
    const cards = renderDetail();
    const order = () =>
      within(cards)
        .getAllByTestId("loyalty-transaction-card")
        .map((el) => el.getAttribute("data-tx-id"));

    expect(order()).toEqual(["t-new", "t-old"]);

    fireEvent.click(within(cards).getByRole("button", { name: "Direção" }));

    expect(order()).toEqual(["t-old", "t-new"]);
  });

  it("sorts by expiration when selected", () => {
    const cards = renderDetail();

    fireEvent.change(within(cards).getByRole("combobox"), { target: { value: "expiresAt" } });

    // desc by expiresAt: the purchase has an expiry, the redeem has none ("")
    expect(
      within(cards)
        .getAllByTestId("loyalty-transaction-card")
        .map((el) => el.getAttribute("data-tx-id")),
    ).toEqual(["t-old", "t-new"]);
  });

  it("opens the edit dialog from the card actions menu", () => {
    const cards = renderDetail();
    const card = within(cards)
      .getAllByTestId("loyalty-transaction-card")
      .find((el) => el.getAttribute("data-tx-id") === "t-old") as HTMLElement;

    fireEvent.click(within(card).getByRole("button", { name: "Ações" }));
    fireEvent.click(screen.getByText("Editar"));

    expect(screen.getByTestId("edit-modal")).toHaveAttribute("data-tx-id", "t-old");
  });

  it("shows the empty state instead of cards when there are no transactions", () => {
    render(<LoyaltyProgramDetail program={program} report={{ summary, transactions: [] }} />);

    expect(screen.getByText("Nenhuma transação registrada.")).toBeInTheDocument();
    expect(screen.queryByTestId("loyalty-transaction-cards")).not.toBeInTheDocument();
  });

  it("shows the bonus badge and the origin cost for a bonus transfer-in", () => {
    const cards = renderDetail([
      tx({
        id: "t-bonus",
        type: "TRANSFER_IN",
        points: 38100,
        costBrl: 857.6,
        transferId: "tr1",
        transfer: {
          pointsSent: 30000,
          pointsReceived: 38100,
          fromProgramName: "Livelo",
          toProgramName: "LATAM Pass",
        },
      }),
    ]);

    expect(within(cards).getByTestId("loyalty-bonus-breakdown")).toHaveTextContent("27%");
    expect(within(cards).getByText(/origem/i)).toHaveTextContent("28,59");
    expect(within(cards).queryByText("Sem custo")).not.toBeInTheDocument();
  });

  it("shows 'Sem custo' instead of R$ 0,00 when the inherited cost is zero", () => {
    const cards = renderDetail([
      tx({
        id: "t-zero",
        type: "TRANSFER_IN",
        points: 13125,
        costBrl: 0,
        transferId: "tr2",
        transfer: {
          pointsSent: 10500,
          pointsReceived: 13125,
          fromProgramName: "Livelo",
          toProgramName: "LATAM Pass",
        },
      }),
    ]);

    expect(within(cards).getByTestId("loyalty-bonus-breakdown")).toHaveTextContent("25%");
    expect(within(cards).getByText(/Sem custo/)).toBeInTheDocument();
    expect(within(cards).queryByText(/0,00/)).not.toBeInTheDocument();
  });

  it("shows the bonus as its own line referencing the transfer and its origin program", () => {
    const cards = renderDetail([
      tx({
        id: "t-ref",
        type: "TRANSFER_IN",
        points: 12000,
        costBrl: 200,
        transferId: "tr3",
        transfer: {
          pointsSent: 10000,
          pointsReceived: 12000,
          fromProgramName: "Livelo",
          toProgramName: "LATAM Pass",
        },
      }),
    ]);

    const bonus = within(cards).getByTestId("loyalty-bonus-breakdown");
    expect(bonus).toHaveTextContent("Bônus");
    expect(bonus).toHaveTextContent("+2.000");
    expect(bonus).toHaveTextContent("20%");
    expect(bonus).toHaveTextContent("10.000 pts");
    expect(bonus).toHaveTextContent("Livelo");
    // the transfer line itself now shows only the transferred points
    const card = within(cards).getByTestId("loyalty-transaction-card");
    expect(card).toHaveTextContent("+10.000");
    expect(card).not.toHaveTextContent("+12.000");
  });

  it("renders the bonus as its own aligned table row, one cell per column", () => {
    renderDetail([
      tx({
        id: "t-table",
        type: "TRANSFER_IN",
        points: 12000,
        costBrl: 200,
        transferId: "tr5",
        transfer: {
          pointsSent: 10000,
          pointsReceived: 12000,
          fromProgramName: "Livelo",
          toProgramName: "LATAM Pass",
        },
      }),
    ]);

    const row = screen.getByTestId("loyalty-bonus-row");
    const cells = within(row).getAllByRole("cell");
    expect(cells).toHaveLength(8);
    expect(cells[1]).toHaveTextContent("Bônus");
    expect(cells[1]).toHaveTextContent("20%");
    expect(cells[2]).toHaveTextContent("+2.000");
    expect(cells[6]).toHaveTextContent("10.000 pts");
    expect(cells[6]).toHaveTextContent("Livelo");
    expect(within(row).queryByRole("button")).not.toBeInTheDocument();
    for (const cell of cells) expect(cell).not.toHaveAttribute("colspan");
  });

  it("does not show a bonus line for a transfer without bonus", () => {
    const cards = renderDetail([
      tx({
        id: "t-plain",
        type: "TRANSFER_IN",
        points: 1000,
        costBrl: 20,
        transferId: "tr4",
        transfer: {
          pointsSent: 1000,
          pointsReceived: 1000,
          fromProgramName: "Livelo",
          toProgramName: "LATAM Pass",
        },
      }),
    ]);

    expect(within(cards).queryByTestId("loyalty-bonus-breakdown")).not.toBeInTheDocument();
  });

  describe("program header", () => {
    const plain = (el: HTMLElement) => el.textContent?.replace(/\u00a0/g, " ");

    it("names the program and shows its balance with the reference range", () => {
      render(
        <LoyaltyProgramDetail
          program={{ ...program, referenceMinPer1kBrl: 24, referenceMaxPer1kBrl: 26 }}
          report={{ summary, transactions: [] }}
        />,
      );
      expect(screen.getByRole("heading", { name: "Smiles", level: 1 })).toBeInTheDocument();
      expect(plain(screen.getByText(/1\.000 milhas/))).toBe(
        "1.000 milhas · referência R$ 24,00 – R$ 26,00",
      );
    });

    it("says when the reference is not set", () => {
      renderEmptyDetail();
      expect(plain(screen.getByText(/1\.000 milhas/))).toBe(
        "1.000 milhas · referência do milheiro não definida",
      );
    });

    it("opens the new transaction form from the header", () => {
      renderEmptyDetail();
      expect(screen.queryByTestId("add-modal")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "+ Nova transação" }));
      expect(screen.getByTestId("add-modal")).toBeInTheDocument();
    });

    it("opens the purchase simulator and the program editor", () => {
      renderEmptyDetail();
      expect(screen.queryByLabelText(/Valor pago/)).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Simular compra" }));
      expect(screen.getByLabelText(/Valor pago/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      fireEvent.click(screen.getByRole("button", { name: "Editar programa" }));
      expect(screen.getByLabelText("Referência mínima por milheiro")).toBeInTheDocument();
    });
  });

  describe("summary", () => {
    it("shows the program figures in one card, hiding expired points when there are none", () => {
      renderEmptyDetail();
      const card = screen.getByRole("region", { name: "Resumo do programa" });
      expect(within(card).getByText("Saldo")).toBeInTheDocument();
      expect(within(card).getByText("Investido")).toBeInTheDocument();
      expect(within(card).getByText("Custo/1k")).toBeInTheDocument();
      expect(within(card).getByText("Resgatado")).toBeInTheDocument();
      expect(within(card).queryByText("Expirados")).not.toBeInTheDocument();
      expect(within(card).getByText("sem resgates")).toBeInTheDocument();
    });

    it("shows expired points and the ROI once there are some", () => {
      render(
        <LoyaltyProgramDetail
          program={program}
          report={{
            summary: { ...summary, totalExpired: 500, totalValueRedeemed: 150, overallRoi: 50 },
            transactions: [],
          }}
        />,
      );
      const card = screen.getByRole("region", { name: "Resumo do programa" });
      expect(within(card).getByText("Expirados")).toBeInTheDocument();
      expect(within(card).getByText("50,0%")).toBeInTheDocument();
    });
  });

  describe("pagination", () => {
    const many = Array.from({ length: 25 }, (_, i) =>
      tx({
        id: `t${i}`,
        type: "EARN",
        points: 100 + i,
        date: `2026-01-${String(i + 1).padStart(2, "0")}T12:00:00.000Z`,
        description: `Acúmulo ${i + 1}`,
      }),
    );

    it("shows ten transactions per page, newest first, and moves between pages", () => {
      const cards = renderDetail(many);
      expect(within(cards).getByText("Acúmulo 25")).toBeInTheDocument();
      expect(within(cards).queryByText("Acúmulo 15")).not.toBeInTheDocument();
      expect(screen.getAllByText("1 / 3").length).toBeGreaterThan(0);

      fireEvent.click(screen.getByRole("button", { name: "Próximo →" }));
      expect(within(cards).getByText("Acúmulo 15")).toBeInTheDocument();
      expect(within(cards).queryByText("Acúmulo 25")).not.toBeInTheDocument();
    });
  });
});
