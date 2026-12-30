/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { toast } from "sonner";
import { BulkAddClient } from "@/components/transactions/bulk-add/BulkAddClient";
import { submitPurchase } from "@/components/transactions/bulk-add/submitPurchase";
import { submitRow } from "@/components/transactions/bulk-add/submitRow";

const push = jest.fn();
const refresh = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/components/transactions/bulk-add/submitRow", () => ({ submitRow: jest.fn() }));
jest.mock("@/components/transactions/bulk-add/submitPurchase", () => ({
  submitPurchase: jest.fn(),
}));

// Popover-based pickers need a real browser; everything else on the page is real.
jest.mock("@/components/ui/category-combobox", () => ({ CategoryCombobox: () => null }));
jest.mock("@/components/ui/date-picker", () => ({ DatePicker: () => null }));
jest.mock("@/components/ui/month-picker", () => ({
  MonthPicker: ({ ariaLabel, onChange }: { ariaLabel: string; onChange: (v: string) => void }) => (
    <button type="button" aria-label={ariaLabel} onClick={() => onChange("2026-12")}>
      {ariaLabel}
    </button>
  ),
}));
jest.mock("@/components/ui/currency-input", () => ({
  CurrencyInput: ({
    value,
    onChange,
    disabled,
    "aria-label": ariaLabel,
  }: {
    value: string;
    onChange: (v: string) => void;
    disabled?: boolean;
    "aria-label"?: string;
  }) => (
    <input
      aria-label={ariaLabel}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

const mockedSubmitRow = jest.mocked(submitRow);
const mockedSubmitPurchase = jest.mocked(submitPurchase);

const people = [
  { id: "person-1", name: "Felipe" },
  { id: "person-2", name: "Ana" },
];
const creditCards = [
  { id: "card-1", name: "Nubank", closureDay: 10 },
  { id: "card-2", name: "Itaú", closureDay: null },
];

function renderClient() {
  return render(
    <BulkAddClient
      people={people}
      categories={[]}
      creditCards={creditCards}
      defaultPersonId="person-1"
    />,
  );
}

const rows = () => screen.getAllByTestId("bulk-add-row");
const inRow = (i: number) => within(rows()[i]);

function typeAmount(i: number, value: string) {
  const field = inRow(i).queryByLabelText("Valor") ?? inRow(i).getByLabelText("Valor total");
  fireEvent.change(field, { target: { value } });
}

function save() {
  fireEvent.click(screen.getByRole("button", { name: /^Salvar \d/ }));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockedSubmitRow.mockResolvedValue({ isDuplicate: false });
  mockedSubmitPurchase.mockResolvedValue({ isDuplicate: false });
});

describe("BulkAddClient", () => {
  it("starts with one row from the defaults and nothing to save", () => {
    renderClient();

    expect(rows()).toHaveLength(1);
    expect(inRow(0).getByLabelText("Pessoa")).toHaveValue("person-1");
    expect(inRow(0).getByLabelText("Pagamento / Fonte")).toHaveValue("PIX");
    expect(screen.getByRole("button", { name: "Salvar 0 lançamentos" })).toBeDisabled();
  });

  it("applies changed defaults to blank rows and to new rows, not to filled ones", () => {
    renderClient();
    typeAmount(0, "10,00");
    fireEvent.click(screen.getByRole("button", { name: "Adicionar linha" }));

    const defaults = within(screen.getByRole("region", { name: "Valores padrão" }));
    fireEvent.change(defaults.getByLabelText("Pagamento"), { target: { value: "card:card-1" } });
    fireEvent.change(defaults.getByLabelText("Pessoa"), { target: { value: "person-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar linha" }));

    expect(inRow(0).getByLabelText("Pagamento / Fonte")).toHaveValue("PIX");
    expect(inRow(1).getByLabelText("Pagamento / Fonte")).toHaveValue("card:card-1");
    expect(inRow(2).getByLabelText("Pessoa")).toHaveValue("person-2");
  });

  it("creates a row on Enter in the last row and focuses it", async () => {
    renderClient();

    fireEvent.keyDown(inRow(0).getByLabelText("Descrição"), { key: "Enter" });

    expect(rows()).toHaveLength(2);
    await waitFor(() => expect(inRow(1).getByLabelText("Descrição")).toHaveFocus());
  });

  it("moves to the next row on Enter without adding one", async () => {
    renderClient();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar linha" }));

    fireEvent.keyDown(inRow(0).getByLabelText("Descrição"), { key: "Enter" });

    expect(rows()).toHaveLength(2);
    await waitFor(() => expect(inRow(1).getByLabelText("Descrição")).toHaveFocus());
  });

  it("copies a row right below it, without the amount", () => {
    renderClient();
    fireEvent.change(inRow(0).getByLabelText("Descrição"), { target: { value: "Uber" } });
    typeAmount(0, "12,00");

    fireEvent.click(inRow(0).getByRole("button", { name: "Copiar linha" }));

    expect(rows()).toHaveLength(2);
    expect(inRow(1).getByLabelText("Descrição")).toHaveValue("Uber");
    expect(inRow(1).getByLabelText("Valor")).toHaveValue("");
  });

  it("totals what is waiting in the footer", () => {
    renderClient();
    typeAmount(0, "10,00");
    fireEvent.click(screen.getByRole("button", { name: "Adicionar linha" }));
    fireEvent.change(inRow(1).getByLabelText("Pagamento / Fonte"), {
      target: { value: "income:SALARY" },
    });
    typeAmount(1, "100,00");

    expect(screen.getByRole("button", { name: "Salvar 2 lançamentos" })).toBeEnabled();
    expect(screen.getByText(/−R\$\s10,00/)).toBeInTheDocument();
    expect(screen.getByText(/\+R\$\s100,00/)).toBeInTheDocument();
  });

  it("sends card rows as purchases and the rest as entries, then goes back", async () => {
    renderClient();
    typeAmount(0, "10,00");
    fireEvent.click(screen.getByRole("button", { name: "Adicionar linha" }));
    fireEvent.change(inRow(1).getByLabelText("Pagamento / Fonte"), {
      target: { value: "card:card-2" },
    });
    fireEvent.change(inRow(1).getByLabelText("Número de parcelas"), { target: { value: "3" } });
    fireEvent.change(inRow(1).getByLabelText("Valor da parcela"), { target: { value: "25,00" } });
    fireEvent.click(inRow(1).getByRole("button", { name: "Fatura" }));

    save();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/transactions"));
    expect(mockedSubmitRow).toHaveBeenCalledWith(
      expect.objectContaining({ amount: "10,00", payment: "PIX" }),
    );
    expect(mockedSubmitPurchase).toHaveBeenCalledWith(
      "person-1",
      expect.objectContaining({ amount: "75,00", numberOfInstallments: "3" }),
      "card-2",
      "2026-12",
    );
    expect(toast.success).toHaveBeenCalledWith("2 lançamento(s) salvo(s).");
  });

  it("flags a card row without a bill and keeps the page", async () => {
    renderClient();
    fireEvent.change(inRow(0).getByLabelText("Pagamento / Fonte"), {
      target: { value: "card:card-2" },
    });
    typeAmount(0, "50,00");

    save();

    expect(await screen.findByRole("alert")).toHaveTextContent("Informe a fatura (mês).");
    expect(mockedSubmitPurchase).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("1 linha(s) com erro. Corrija e salve novamente.");
  });

  it("splits a card purchase between two people and sends the shares", async () => {
    renderClient();
    expect(inRow(0).queryByRole("button", { name: "Dividir" })).toBeNull();
    fireEvent.change(inRow(0).getByLabelText("Pagamento / Fonte"), {
      target: { value: "card:card-1" },
    });
    expect(inRow(0).getByRole("button", { name: "Dividir" })).toBeDisabled();
    typeAmount(0, "90,00");

    fireEvent.click(inRow(0).getByRole("button", { name: "Dividir" }));

    expect(inRow(0).queryByLabelText("Pessoa")).toBeNull();
    expect(inRow(0).getByText("2 pessoas")).toBeInTheDocument();
    expect(inRow(0).getByLabelText("Valor de Felipe")).toHaveValue("45,00");
    fireEvent.change(inRow(0).getByLabelText("Valor de Felipe"), { target: { value: "30,00" } });
    expect(inRow(0).getByLabelText("Valor de Ana")).toHaveValue("60,00");

    save();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/transactions"));
    expect(mockedSubmitPurchase).toHaveBeenCalledWith(
      "person-1",
      expect.objectContaining({
        splits: [
          expect.objectContaining({ personId: "person-1", amount: "30,00" }),
          expect.objectContaining({ personId: "person-2", amount: "60,00" }),
        ],
      }),
      "card-1",
      expect.any(String),
    );
  });

  it("goes back to one person when the split is cancelled", () => {
    renderClient();
    fireEvent.change(inRow(0).getByLabelText("Pagamento / Fonte"), {
      target: { value: "card:card-1" },
    });
    typeAmount(0, "90,00");

    fireEvent.click(inRow(0).getByRole("button", { name: "Dividir" }));
    fireEvent.click(inRow(0).getByRole("button", { name: "Cancelar divisão" }));

    expect(inRow(0).getByLabelText("Pessoa")).toHaveValue("person-1");
    expect(inRow(0).queryByLabelText("Valor de Ana")).toBeNull();
  });

  it("locks saved rows and refreshes when only some rows fail", async () => {
    mockedSubmitRow
      .mockResolvedValueOnce({ isDuplicate: false })
      .mockRejectedValueOnce(new Error("Pessoa não encontrada."));
    renderClient();
    typeAmount(0, "10,00");
    fireEvent.click(screen.getByRole("button", { name: "Adicionar linha" }));
    typeAmount(1, "20,00");

    save();

    expect(await screen.findByRole("alert")).toHaveTextContent("Pessoa não encontrada.");
    expect(inRow(0).getByLabelText("Descrição")).toBeDisabled();
    expect(refresh).toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Salvar 1 lançamento" })).toBeEnabled();
  });
});
