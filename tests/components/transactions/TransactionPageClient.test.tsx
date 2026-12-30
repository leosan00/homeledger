/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { PrivacyProvider } from "@/components/layout/PrivacyProvider";
import { TransactionPageClient } from "@/components/transactions/TransactionPageClient";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/components/ui/category-combobox", () => ({ CategoryCombobox: () => null }));
jest.mock("@/components/ui/date-picker", () => ({ DatePicker: () => null }));
jest.mock("@/components/ui/currency-input", () => ({ CurrencyInput: () => null }));

// cmdk observes its list element's size; jsdom has no ResizeObserver.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView = jest.fn();

const people = [
  { id: "p1", name: "Ana" },
  { id: "p2", name: "Felipe" },
];
const categories = [{ id: "food", name: "Mercado", parentId: null }];
const creditCards = [
  {
    id: "nu",
    name: "Nubank",
    closureDay: 5,
  },
];

function renderPage() {
  render(
    <PrivacyProvider>
      <TransactionPageClient
        year={2026}
        month={12}
        people={people}
        categories={categories}
        creditCards={creditCards}
        transactions={[
          {
            id: "t1",
            personId: "p1",
            type: "EXPENSE",
            amount: 287.4,
            date: "2026-12-19T00:00:00.000Z",
            description: "Pão de Açúcar",
            paymentMethod: "PIX",
            categoryId: "food",
          },
          {
            id: "t2",
            personId: "p2",
            type: "INCOME",
            amount: 9800,
            date: "2026-12-18T00:00:00.000Z",
            description: "Salário",
            paymentMethod: "BANK_TRANSFER",
          },
        ]}
        installments={[
          {
            id: "i1",
            installmentNumber: 3,
            amount: 499,
            dueYear: 2026,
            dueMonth: 12,
            isPaid: false,
            personId: "p2",
            purchaseDescription: "Geladeira",
            purchaseDate: "2026-10-18T00:00:00.000Z",
            numberOfInstallments: 10,
            creditCardId: "nu",
            purchaseTotalAmount: 4990,
          },
        ]}
      />
    </PrivacyProvider>,
  );
}

const table = () => screen.getByRole("table");
const bodyRows = () => within(table()).getAllByRole("row").slice(1);

describe("TransactionPageClient", () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ pending: [] }) });
  });

  it("lists transactions and card installments together, newest first", () => {
    renderPage();
    expect(bodyRows().map((r) => within(r).getAllByRole("cell")[1].textContent)).toEqual([
      "Pão de Açúcar",
      "Salário",
      expect.stringContaining("Geladeira"),
    ]);
    expect(within(table()).getByText(/parcela 3 de 10 · total R\$\s4\.990,00/)).toBeInTheDocument();
    expect(within(table()).getByText("Nubank")).toBeInTheDocument();
  });

  it("summarizes the month's income, expenses and balance below the header", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Transações" })).toBeInTheDocument();
    const summary = screen.getByRole("region", { name: "Resumo do mês" });
    const card = (label: string) =>
      within(summary)
        .getByText(label)
        .closest("[data-summary-card]")
        ?.textContent?.replace(/\s/g, " ");
    // Desktop cards show the currency; the compact phone card drops it to fit three columns.
    expect(card("Receitas")).toContain("+ R$ 9.800,00");
    expect(card("Despesas")).toContain("− R$ 786,40");
    expect(card("Saldo")).toContain("R$ 9.013,60");
    expect(card("Receitas")).toContain("+ 9.800,00");
  });

  it("keeps the amounts out of the header, which explains what the list covers", () => {
    renderPage();
    const header = screen.getByRole("heading", { level: 1, name: "Transações" }).closest("header");
    expect(header).toHaveTextContent("Compras feitas no mês.");
    expect(header?.textContent).not.toMatch(/R\$/);
    expect(screen.getAllByText(/Compras feitas no mês\./)).toHaveLength(1);
  });

  it("sorts by amount from the column header", () => {
    renderPage();
    const amountHeader = within(table()).getByRole("columnheader", { name: /Valor/ });
    expect(amountHeader).toHaveAttribute("aria-sort", "none");
    fireEvent.click(within(amountHeader).getByRole("button"));
    expect(amountHeader).toHaveAttribute("aria-sort", "descending");
    expect(within(bodyRows()[0]).getAllByRole("cell")[1]).toHaveTextContent("Salário");
    expect(screen.getByText("Ordenado por valor · maior valor primeiro")).toBeInTheDocument();
  });

  it("filters by several payments at once and clears them", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Pagamento/ }));
    const list = await screen.findByRole("listbox");
    fireEvent.click(within(list).getByRole("option", { name: /Nubank/ }));
    expect(bodyRows()).toHaveLength(1);
    expect(screen.getByText("1 de 3 lançamentos")).toBeInTheDocument();
    fireEvent.click(within(list).getByRole("option", { name: /PIX/ }));
    expect(bodyRows()).toHaveLength(2);
    expect(screen.getByRole("button", { name: /Pagamento/ })).toHaveTextContent("Nubank");
    fireEvent.click(within(list).getByRole("option", { name: "Limpar filtro" }));
    expect(bodyRows()).toHaveLength(3);
  });

  it("marks each row as one-off, recurring or card", () => {
    renderPage();
    const origin = (name: string) =>
      within(table())
        .getByText(name)
        .closest("tr")
        ?.querySelector("[data-origin]")
        ?.getAttribute("data-origin");
    expect(origin("Geladeira")).toBe("card");
    expect(origin("Pão de Açúcar")).toBe("single");
  });

  it("filters by entry kind", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Lançamento/ }));
    const list = await screen.findByRole("listbox");
    fireEvent.click(within(list).getByRole("option", { name: /Cartão/ }));
    expect(bodyRows()).toHaveLength(1);
    expect(within(table()).getByText("Geladeira")).toBeInTheDocument();
  });

  it("filters card entries from the phone chips", () => {
    renderPage();
    const card = screen.getByRole("button", { name: "Cartão", pressed: false });
    fireEvent.click(card);
    expect(card).toHaveAttribute("aria-pressed", "true");
    expect(bodyRows()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Todas" }));
    expect(bodyRows()).toHaveLength(3);
  });

  it("shows how many rows each filter value has", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Tipo/ }));
    const list = await screen.findByRole("listbox");
    expect(
      within(list)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Despesas2", "Receitas1"]);
  });

  it("says when filters hide everything and offers to clear them", () => {
    renderPage();
    fireEvent.change(screen.getAllByRole("searchbox", { name: "Buscar" })[0], {
      target: { value: "nada disso" },
    });
    expect(screen.getByText("Nenhum lançamento com esses filtros.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(bodyRows()).toHaveLength(3);
  });

  it("opens the new-transaction and recurring sheets from the header", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "+ Nova transação" }));
    expect(screen.getByRole("dialog", { name: "Nova transação" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByRole("button", { name: "Mais tipos de lançamento" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "+ Recorrente" }));
    expect(
      await screen.findByRole("dialog", { name: "Nova transação recorrente" }),
    ).toBeInTheDocument();
  });

  it("opens the edit sheet when a row is clicked", () => {
    renderPage();
    fireEvent.click(bodyRows()[0]);
    expect(screen.getByRole("dialog", { name: "Editar transação" })).toBeInTheDocument();
  });
});
