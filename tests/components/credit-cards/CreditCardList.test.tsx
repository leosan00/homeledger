/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { CreditCardList } from "@/components/credit-cards/CreditCardList";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: jest.fn() }) }));

const nubank = {
  id: "c1",
  name: "Nubank",
  closureDay: 28,
  dueDayOfMonth: 5,
  color: "#6b2fa8",
  loyaltyProgramId: "prog-1",
  pointsPerDollar: 1,
};

const xp = {
  ...nubank,
  id: "c2",
  name: "XP Visa",
  closureDay: null,
  color: "#262626",
  loyaltyProgramId: null,
  pointsPerDollar: null,
};

const programs = [{ id: "prog-1", name: "Smiles" }];

const bill = [
  {
    card: { id: "c1" },
    total: 3412.8,
    installments: [{ amount: 3412.8, isPaid: false }],
    refunds: [],
  },
];

function mockFetch() {
  global.fetch = jest.fn((url: string, init?: RequestInit) => {
    if (url.startsWith("/api/credit-cards/bill")) {
      return Promise.resolve({ ok: true, json: async () => ({ bill }) });
    }
    if (init?.method === "DELETE") return Promise.resolve({ ok: true, json: async () => ({}) });
    return Promise.resolve({ ok: true, json: async () => ({ cards: [xp] }) });
  }) as jest.Mock;
}

beforeEach(mockFetch);

function renderList(cards = [nubank, xp]) {
  render(<CreditCardList initialCards={cards} loyaltyPrograms={programs} personId="" />);
}

describe("CreditCardList", () => {
  it("shows each card's rules, loyalty program and current bill", async () => {
    renderList();
    const tile = screen.getByRole("article", { name: "Nubank" });
    expect(within(tile).getByText("dia 28")).toBeTruthy();
    expect(within(tile).getByText("dia 05")).toBeTruthy();
    expect(within(tile).getByText("Smiles · 1,0 pt por US$")).toBeTruthy();
    await waitFor(() => expect(within(tile).getByText(/3\.412,80/)).toBeTruthy());
  });

  it("hides the rows a card does not have", () => {
    renderList();
    const tile = screen.getByRole("article", { name: "XP Visa" });
    expect(within(tile).queryByText("Fecha")).toBeNull();
    expect(within(tile).getByText("dia 05")).toBeTruthy();
    expect(within(tile).queryByText("Milhas")).toBeNull();
  });

  it("sums what is open in the header", async () => {
    renderList();
    expect(screen.getByRole("heading", { name: "Cartões", level: 1 })).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByText(/2 cartões · R\$\s3\.412,80 em faturas abertas/)).toBeTruthy(),
    );
  });

  it("deletes a card from its menu", async () => {
    renderList();
    const tile = screen.getByRole("article", { name: "Nubank" });
    fireEvent.click(within(tile).getByRole("button", { name: "Ações de Nubank" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Excluir" }));
    await waitFor(() =>
      expect(global.fetch).toHaveBeenCalledWith("/api/credit-cards/c1", { method: "DELETE" }),
    );
    await waitFor(() => expect(screen.queryByRole("article", { name: "Nubank" })).toBeNull());
  });

  it("adds a card only from the header when cards exist", async () => {
    renderList();
    expect(screen.queryByRole("button", { name: "Adicionar cartão" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "+ Novo cartão" }));
    expect(await screen.findByRole("heading", { name: "Novo cartão" })).toBeTruthy();
  });

  it("shows the add tile as the empty state", async () => {
    renderList([]);
    expect(screen.getByText("Nenhum cartão cadastrado.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar cartão" }));
    expect(await screen.findByRole("heading", { name: "Novo cartão" })).toBeTruthy();
  });
});
