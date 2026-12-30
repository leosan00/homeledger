/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { BillView } from "@/components/credit-cards/BillView";
import type { BillEntry } from "@/components/credit-cards/BillView.types";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

jest.mock("@/components/transactions/UnifiedTransactionForm", () => ({
  UnifiedTransactionForm: ({ initialValues }: { initialValues: { personId: string } }) => (
    <div data-testid="unified-transaction-form" data-person-id={initialValues.personId} />
  ),
}));

jest.mock("@/components/credit-cards/CreditCardRefundForm", () => ({
  CreditCardRefundForm: ({ defaultPersonId }: { defaultPersonId?: string }) => (
    <div data-testid="refund-form" data-person-id={defaultPersonId} />
  ),
}));

const card = (id: string, name: string) => ({
  id,
  name,
  closureDay: null,
  dueDayOfMonth: 10,
});

const installment = (id: string, description: string, amount: number, isPaid = false) => ({
  id,
  creditCardPurchaseId: `p-${id}`,
  installmentNumber: 3,
  amount,
  dueYear: 2027,
  dueMonth: 1,
  isPaid,
  purchaseDescription: description,
  personId: "person-1",
  categoryId: null,
  numberOfInstallments: 10,
  purchaseDate: "2026-10-18T00:00:00.000Z",
});

const BILL: BillEntry[] = [
  {
    card: card("c1", "Itaú Azul"),
    dueDayOfMonth: 10,
    installments: [installment("i1", "Geladeira", 499)],
    refunds: [],
    total: 499,
  },
  {
    card: card("c2", "XP Visa"),
    dueDayOfMonth: 10,
    installments: [installment("i2", "iFood", 78.9, true)],
    refunds: [],
    total: 78.9,
  },
];

let fetchMock: jest.Mock;

function mockFetchResponses(bill: BillEntry[] = []) {
  fetchMock = jest.fn((url: string) => {
    if (url.includes("/api/people")) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ people: [{ id: "person-1", name: "Ana" }] }),
      });
    }
    if (url.includes("/api/categories")) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ categories: [] }) });
    }
    if (url.includes("/api/credit-cards/bill")) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ bill }) });
    }
    if (url.includes("/api/credit-cards")) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ cards: [] }) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
  });
  global.fetch = fetchMock as unknown as typeof fetch;
}

async function openRefundDialog() {
  fireEvent.click(await screen.findByRole("button", { name: "Mais ações" }));
  fireEvent.click(await screen.findByRole("menuitem", { name: "Novo estorno" }));
}

describe("BillView", () => {
  beforeEach(() => {
    mockFetchResponses();
  });

  it("prefills the Pessoa field in the 'Nova transação' dialog from initialPersonId", async () => {
    render(<BillView initialPersonId="person-1" />);

    fireEvent.click(await screen.findByRole("button", { name: /Nova compra/i }));

    expect(screen.getByTestId("unified-transaction-form")).toHaveAttribute(
      "data-person-id",
      "person-1",
    );
  });

  it("prefills the Pessoa field in the 'Novo estorno' dialog from initialPersonId", async () => {
    render(<BillView initialPersonId="person-1" />);

    await openRefundDialog();

    expect(screen.getByTestId("refund-form")).toHaveAttribute("data-person-id", "person-1");
  });

  it("does not prefill the Pessoa field when no initialPersonId is set", async () => {
    render(<BillView />);

    fireEvent.click(await screen.findByRole("button", { name: /Nova compra/i }));
    expect(screen.getByTestId("unified-transaction-form")).toHaveAttribute("data-person-id", "");
  });

  it("shows an empty state when the month has no bill", async () => {
    render(<BillView />);

    expect(await screen.findByText("Nenhuma fatura neste mês")).toBeInTheDocument();
  });

  describe("with cards", () => {
    beforeEach(() => {
      mockFetchResponses(BILL);
    });

    it("sums what is still open in the header", async () => {
      render(<BillView />);

      expect(await screen.findByText(/2 cartões · R\$\s499,00 em aberto/)).toBeInTheDocument();
    });

    it("counts a partly paid bill by what is left, and signs purchases and refunds", async () => {
      mockFetchResponses([
        {
          ...BILL[0],
          installments: [installment("i1", "Geladeira", 499), installment("i3", "Pago", 100, true)],
          refunds: [
            {
              id: "r1",
              creditCardId: "c1",
              personId: "person-1",
              description: "Estorno Amazon",
              amount: 50,
              refundDate: "2026-11-20T00:00:00.000Z",
              categoryId: null,
            },
          ],
          total: 549,
        },
      ]);
      render(<BillView />);

      expect(await screen.findByText(/R\$\s449,00 em aberto/)).toBeInTheDocument();
      const table = screen.getByRole("table", { name: "Lançamentos de Itaú Azul" });
      expect(within(table).getByText(/^−\sR\$\s499,00$/)).toBeInTheDocument();
      expect(within(table).getByText(/^\+\sR\$\s50,00$/)).toBeInTheDocument();
    });

    it("opens only the first card, then expands and collapses all", async () => {
      render(<BillView />);

      const itau = await screen.findByRole("button", { name: /Itaú Azul/ });
      const xp = screen.getByRole("button", { name: /XP Visa/ });
      expect(itau).toHaveAttribute("aria-expanded", "true");
      expect(xp).toHaveAttribute("aria-expanded", "false");
      expect(screen.getByRole("table", { name: "Lançamentos de Itaú Azul" })).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Expandir todas" }));
      expect(xp).toHaveAttribute("aria-expanded", "true");

      fireEvent.click(screen.getByRole("button", { name: "Recolher todas" }));
      expect(itau).toHaveAttribute("aria-expanded", "false");
      expect(xp).toHaveAttribute("aria-expanded", "false");
    });

    it("shows each card's status and the installment detail", async () => {
      render(<BillView />);

      expect(await screen.findByRole("button", { name: /Itaú Azul.*Aberta/ })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /XP Visa.*Paga/ })).toBeInTheDocument();
      const table = screen.getByRole("table", { name: "Lançamentos de Itaú Azul" });
      expect(within(table).getAllByText(/parcela 3 de 10 · Ana/).length).toBeGreaterThan(0);
      expect(within(table).getByText("Total da fatura")).toBeInTheDocument();
    });

    it("filters the open card's rows by description and sorts them by amount", async () => {
      mockFetchResponses([
        {
          ...BILL[0],
          installments: [
            { ...installment("i1", "Geladeira", 499), purchaseDate: "2026-10-18T00:00:00.000Z" },
            { ...installment("i3", "Padaria", 30), purchaseDate: "2026-11-20T00:00:00.000Z" },
          ],
          total: 529,
        },
      ]);
      render(<BillView />);
      const table = await screen.findByRole("table", { name: "Lançamentos de Itaú Azul" });
      const descriptions = () =>
        within(table)
          .getAllByRole("row")
          .slice(1, -1)
          .map((r) => within(r).getByText(/Geladeira|Padaria/).textContent);

      expect(descriptions()).toEqual(["Padaria", "Geladeira"]);

      fireEvent.click(within(table).getByRole("button", { name: /Valor/ }));
      expect(descriptions()).toEqual(["Geladeira", "Padaria"]);

      fireEvent.change(screen.getByRole("searchbox", { name: "Buscar descrição" }), {
        target: { value: "pada" },
      });
      expect(descriptions()).toEqual(["Padaria"]);

      fireEvent.change(screen.getByRole("searchbox", { name: "Buscar descrição" }), {
        target: { value: "xyz" },
      });
      expect(within(table).getByText("Nenhum lançamento encontrado")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Limpar" }));
      expect(descriptions()).toEqual(["Geladeira", "Padaria"]);
    });

    it("marks a card's bill as paid", async () => {
      render(<BillView />);

      fireEvent.click(await screen.findByRole("button", { name: "Marcar como paga" }));

      await waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith(
          "/api/installments/bulk-paid",
          expect.objectContaining({ body: JSON.stringify({ ids: ["i1"] }) }),
        ),
      );
      expect(await screen.findByRole("button", { name: /Itaú Azul.*Paga/ })).toBeInTheDocument();
    });

    it("exports the open card's bill as CSV", async () => {
      const createObjectURL = jest.fn(() => "blob:fatura");
      URL.createObjectURL = createObjectURL;
      URL.revokeObjectURL = jest.fn();
      const click = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
      render(<BillView />);

      fireEvent.click(await screen.findByRole("button", { name: "Exportar" }));

      expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
      const link = click.mock.contexts[0] as HTMLAnchorElement;
      expect(link.download).toMatch(/^fatura-itau-azul-\d{4}-\d{2}\.csv$/);
      click.mockRestore();
    });
  });
});
