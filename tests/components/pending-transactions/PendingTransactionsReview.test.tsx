/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";
import { PendingTransactionsReview } from "@/components/pending-transactions/PendingTransactionsReview";

jest.mock("sonner", () => ({
  toast: { success: jest.fn(), error: jest.fn(), warning: jest.fn() },
}));

const pending = [
  {
    id: "p1",
    personId: "felipe",
    amount: 215.1,
    occurredOn: "2026-12-18T00:00:00.000Z",
    createdAt: "2026-12-18T12:00:00.000Z",
    merchant: "Posto Shell",
    cardName: "Nubank",
    creditCardId: "card-1",
    suggestedCategoryId: "transporte",
  },
  {
    id: "p2",
    personId: "ana",
    amount: 189.9,
    occurredOn: "2026-12-17T00:00:00.000Z",
    createdAt: "2026-12-17T12:00:00.000Z",
    merchant: "Amazon",
    cardName: "",
    creditCardId: null,
    suggestedCategoryId: null,
  },
];

const fetchMock = jest.fn();
let batchResults: unknown[] = [];

function respond(body: unknown, ok = true) {
  return { ok, json: async () => body };
}

beforeEach(() => {
  jest.clearAllMocks();
  batchResults = [{ id: "p1", action: "confirm", status: "ok", isDuplicate: false }];
  fetchMock.mockImplementation(async (url: string) => {
    if (url === "/api/pending-transactions") return respond({ pending });
    if (url === "/api/credit-cards")
      return respond({ cards: [{ id: "card-1", name: "Nubank", closureDay: 10 }] });
    if (url === "/api/categories")
      return respond({
        categories: [
          { id: "transporte", name: "Transporte", parentId: null },
          { id: "casa", name: "Casa", parentId: null },
        ],
      });
    if (url === "/api/people")
      return respond({
        people: [
          { id: "felipe", name: "Felipe" },
          { id: "ana", name: "Ana" },
        ],
      });
    if (url === "/api/pending-transactions/batch") return respond({ results: batchResults });
    return respond({}, false);
  });
  global.fetch = fetchMock as unknown as typeof fetch;
});

function batchBodies() {
  return fetchMock.mock.calls
    .filter(([url]) => url === "/api/pending-transactions/batch")
    .map(([, init]) => JSON.parse(init.body));
}

async function renderTable() {
  render(<PendingTransactionsReview />);
  return screen.findByRole("table");
}

describe("PendingTransactionsReview", () => {
  it("lists each purchase with its person, suggestion and the queue total", async () => {
    const table = await renderTable();

    expect(screen.getByRole("heading", { name: "Caixa de entrada" })).toBeInTheDocument();
    expect(screen.getByText(/2 compras · − R\$\s405,00/)).toBeInTheDocument();
    const shell = within(table).getByRole("row", { name: /Posto Shell/ });
    expect(within(shell).getByText("Felipe")).toBeInTheDocument();
    expect(within(shell).getByText("sugerida")).toBeInTheDocument();
    const amazon = within(table).getByRole("row", { name: /Amazon/ });
    expect(within(amazon).getByText("Escolher categoria")).toBeInTheDocument();
  });

  it("confirms every ready purchase in one batch request", async () => {
    await renderTable();

    fireEvent.click(screen.getByRole("button", { name: "Confirmar 1 pronta" }));

    await waitFor(() => expect(batchBodies()).toHaveLength(1));
    expect(batchBodies()[0]).toEqual({
      confirm: [
        { id: "p1", categoryId: "transporte", creditCardId: "card-1", billingMonth: "2027-01" },
      ],
      discard: [],
    });
    await waitFor(() =>
      expect(within(screen.getByRole("table")).queryByText("Posto Shell")).not.toBeInTheDocument(),
    );
    expect(toast.success).toHaveBeenCalledWith("1 compra confirmada");
  });

  it("discards the selection and keeps purchases that failed", async () => {
    batchResults = [
      { id: "p1", action: "discard", status: "ok" },
      { id: "p2", action: "discard", status: "failed", error: "boom" },
    ];
    const table = await renderTable();

    fireEvent.click(within(table).getByRole("checkbox", { name: "Selecionar todas" }));
    expect(screen.getByText("2 selecionadas")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Descartar 2" }));

    await waitFor(() => expect(batchBodies()[0]).toEqual({ confirm: [], discard: ["p1", "p2"] }));
    await waitFor(() => expect(within(table).queryByText("Posto Shell")).not.toBeInTheDocument());
    expect(within(table).getByText("Amazon")).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalled();
  });

  it("shows an empty inbox", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      respond(url === "/api/pending-transactions" ? { pending: [] } : {}),
    );
    render(<PendingTransactionsReview />);

    expect(await screen.findByText("Caixa vazia")).toBeInTheDocument();
  });
});
