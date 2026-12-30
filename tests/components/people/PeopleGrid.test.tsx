/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { PeopleGrid } from "@/components/people/PeopleGrid";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
const refresh = jest.fn();
const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push }) }));

const household = {
  spent: 400,
  sharePct: 100,
  topCategory: "Transporte",
  payments: ["Nubank", "PIX"],
};
const people = [
  {
    id: "fe",
    name: "Felipe",
    createdAt: "2026-01-05T12:00:00.000Z",
    spent: 300,
    sharePct: 75,
    topCategory: "Transporte",
    payments: ["Nubank", "Débito"],
  },
  {
    id: "ana",
    name: "Ana",
    createdAt: "2026-02-10T12:00:00.000Z",
    spent: 0,
    sharePct: 0,
    topCategory: null,
    payments: [],
  },
];

function renderGrid() {
  return render(
    <PeopleGrid period="month" year={2026} month={12} household={household} people={people} />,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: async () => ({}) })) as jest.Mock;
});

describe("PeopleGrid", () => {
  it("shows the header with the household and people count", () => {
    renderGrid();
    expect(screen.getByRole("heading", { level: 1, name: "Pessoas" })).toBeInTheDocument();
    expect(screen.getByText("Casa · 2 pessoas")).toBeInTheDocument();
    expect(screen.getByText("Dezembro 2026")).toBeInTheDocument();
  });

  it("renders the household card first, without a share bar or actions", () => {
    renderGrid();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(3);
    const casa = within(cards[0]);
    expect(casa.getByRole("heading", { name: "Casa" })).toBeInTheDocument();
    expect(casa.getByText("Despesas da casa")).toBeInTheDocument();
    expect(casa.getByText("Gasto em dezembro")).toBeInTheDocument();
    expect(casa.getByText(/400,00/)).toBeInTheDocument();
    expect(casa.queryByText("Parte do total")).not.toBeInTheDocument();
    expect(casa.queryByRole("button", { name: /Ações/ })).not.toBeInTheDocument();
    expect(casa.getByText("Nubank · PIX")).toBeInTheDocument();
  });

  it("renders each person with since date, share, top category and payments", () => {
    renderGrid();
    const felipe = within(screen.getAllByRole("article")[1]);
    expect(felipe.getByRole("heading", { name: "Felipe" })).toBeInTheDocument();
    expect(felipe.getByText("FE")).toBeInTheDocument();
    expect(felipe.getByText("Desde jan. 2026")).toBeInTheDocument();
    expect(felipe.getByText("75,0%")).toBeInTheDocument();
    expect(felipe.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "75");
    expect(felipe.getByText("Nubank · Débito")).toBeInTheDocument();

    const ana = within(screen.getAllByRole("article")[2]);
    expect(ana.getAllByText("—")).toHaveLength(2);
  });

  it("deletes a person from the card menu", async () => {
    renderGrid();
    fireEvent.click(screen.getByRole("button", { name: "Ações de Ana" }));
    fireEvent.click(screen.getByText("Excluir"));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith("/api/people/ana", { method: "DELETE" }),
    );
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("offers the Atalho token actions in the card menu", () => {
    renderGrid();
    fireEvent.click(screen.getByRole("button", { name: "Ações de Felipe" }));
    expect(screen.getByText("Gerar token do Atalho")).toBeInTheDocument();
    expect(screen.getByText("Revogar token do Atalho")).toBeInTheDocument();
  });

  it("opens the new person dialog from the header", () => {
    renderGrid();
    fireEvent.click(screen.getByRole("button", { name: "+ Nova pessoa" }));
    expect(screen.getByLabelText("Nome")).toBeInTheDocument();
  });

  it("shows the empty state when there are no people", () => {
    render(<PeopleGrid period="month" year={2026} month={12} household={household} people={[]} />);
    expect(screen.getByText("Nenhuma pessoa cadastrada")).toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  it("switches to the year view, keeping the year", () => {
    window.history.pushState({}, "", "/people?year=2026&month=12");
    renderGrid();
    expect(screen.getByRole("button", { name: "Mês" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Ano" }));
    expect(push).toHaveBeenCalledWith("/people?year=2026&month=12&period=year", { scroll: false });
  });

  it("shows the year's spending with a year nav in the year view", () => {
    render(
      <PeopleGrid period="year" year={2026} month={12} household={household} people={people} />,
    );
    expect(screen.getByRole("button", { name: "Ano" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Ano anterior" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mês anterior" })).not.toBeInTheDocument();
    expect(screen.getAllByText("Gasto em 2026")).toHaveLength(3);
  });

  it("goes back to the month view without the period param", () => {
    window.history.pushState({}, "", "/people?year=2025&period=year");
    render(
      <PeopleGrid period="year" year={2025} month={12} household={household} people={people} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mês" }));
    expect(push).toHaveBeenCalledWith("/people?year=2025", { scroll: false });
  });

  it("gives truncated text a title with the full value", () => {
    renderGrid();
    const felipe = within(screen.getAllByRole("article")[1]);
    expect(felipe.getByText("Nubank · Débito")).toHaveAttribute("title", "Nubank · Débito");
    expect(felipe.getByText("Transporte")).toHaveAttribute("title", "Transporte");
    expect(felipe.getByRole("heading", { name: "Felipe" })).toHaveAttribute("title", "Felipe");
    const ana = within(screen.getAllByRole("article")[2]);
    for (const dash of ana.getAllByText("—")) expect(dash).not.toHaveAttribute("title");
  });

  it("marks the spending unavailable instead of showing figures when a read failed", () => {
    render(
      <PeopleGrid
        period="year"
        year={2026}
        month={12}
        household={household}
        people={people}
        spendingUnavailable
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os gastos de 2026.",
    );
    expect(screen.getByRole("button", { name: "Tentar novamente" })).toBeInTheDocument();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(within(card).getByText("Gastos indisponíveis")).toBeInTheDocument();
      expect(within(card).queryByText(/R\$/)).not.toBeInTheDocument();
      expect(within(card).queryByRole("progressbar")).not.toBeInTheDocument();
      expect(within(card).queryByText("Maior categoria")).not.toBeInTheDocument();
    }
    // The person actions stay usable.
    expect(screen.getByRole("button", { name: "Ações de Felipe" })).toBeInTheDocument();
  });
});
