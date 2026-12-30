/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { BulkAddRow } from "@/components/transactions/bulk-add/BulkAddRow";
import { type BulkRow, createEmptyRow } from "@/components/transactions/bulk-add/types";

jest.mock("@/components/ui/category-combobox", () => ({ CategoryCombobox: () => null }));
jest.mock("@/components/ui/date-picker", () => ({ DatePicker: () => null }));
jest.mock("@/components/ui/month-picker", () => ({
  MonthPicker: ({
    ariaLabel,
    placeholder,
    value,
  }: {
    ariaLabel: string;
    placeholder?: string;
    value: string;
  }) => (
    <button type="button" aria-label={ariaLabel}>
      {value || placeholder}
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

const cards = [
  { id: "card-1", name: "Nubank", closureDay: 10 },
  { id: "card-2", name: "Itaú", closureDay: null },
];

function row(patch: Partial<BulkRow> = {}): BulkRow {
  return {
    ...createEmptyRow({ personId: "person-1", date: "2026-08-17", payment: "PIX" }),
    amount: "90,00",
    ...patch,
  };
}

function renderRow(r: BulkRow, handlers: Partial<Record<string, jest.Mock>> = {}) {
  const props = {
    onChange: jest.fn(),
    onRemove: jest.fn(),
    onDuplicate: jest.fn(),
    onEnter: jest.fn(),
    ...handlers,
  };
  render(
    <BulkAddRow
      row={r}
      index={0}
      people={[{ id: "person-1", name: "Felipe" }]}
      categories={[]}
      cards={cards}
      {...props}
    />,
  );
  return props;
}

describe("BulkAddRow", () => {
  it("lists payment methods and cards in one select", () => {
    renderRow(row());
    const payment = screen.getByLabelText("Pagamento / Fonte");

    expect(within(payment).getByRole("option", { name: "PIX" })).toBeInTheDocument();
    expect(within(payment).getByRole("option", { name: "Nubank" })).toHaveValue("card:card-1");
    expect(within(payment).queryByRole("option", { name: /Cartão de Crédito/i })).toBeNull();
  });

  it("shows installments and the bill only for a card purchase", () => {
    renderRow(row({ payment: "card:card-1" }));

    expect(screen.getByLabelText("Número de parcelas")).toBeInTheDocument();
    expect(screen.getByLabelText("Valor total")).toBeInTheDocument();
    // Purchase on Aug 17, card closes on the 10th: the next month's bill is suggested.
    expect(screen.getByRole("button", { name: "Fatura" })).toHaveTextContent("2026-09");
  });

  it("asks for the bill on a card without a closing day", () => {
    renderRow(row({ payment: "card:card-2" }));

    expect(screen.getByRole("button", { name: "Fatura" })).toHaveTextContent("Selecione a fatura");
  });

  it("has no card line for other payments", () => {
    renderRow(row());

    expect(screen.queryByLabelText("Número de parcelas")).toBeNull();
  });

  it("links the installment amount to the total", () => {
    const { onChange } = renderRow(row({ payment: "card:card-1", numberOfInstallments: "3" }));

    fireEvent.change(screen.getByLabelText("Valor da parcela"), { target: { value: "25,00" } });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ amount: "75,00" }));
  });

  it("resets installments when the payment leaves the card", () => {
    const { onChange } = renderRow(
      row({ payment: "card:card-1", numberOfInstallments: "3", billingMonth: "2026-09" }),
    );

    fireEvent.change(screen.getByLabelText("Pagamento / Fonte"), { target: { value: "PIX" } });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ payment: "PIX", numberOfInstallments: "1", billingMonth: "" }),
    );
  });

  it("lists the income sources in the same select as the payments", () => {
    const { onChange } = renderRow(row());
    const method = screen.getByLabelText("Pagamento / Fonte");

    expect(within(method).getByRole("option", { name: "Salário" })).toHaveValue("income:SALARY");
    fireEvent.change(method, { target: { value: "income:FREELANCE" } });
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ type: "income", source: "FREELANCE" }),
    );
  });

  it("has no separate type switch", () => {
    renderRow(row({ type: "income", source: "RENTAL" }));

    expect(screen.queryByRole("button", { name: "Receita" })).toBeNull();
    expect(screen.getByLabelText("Pagamento / Fonte")).toHaveValue("income:RENTAL");
  });

  it("calls onEnter from its text fields only", () => {
    const { onEnter } = renderRow(row());

    fireEvent.keyDown(screen.getByLabelText("Descrição"), { key: "Enter" });
    fireEvent.keyDown(screen.getByLabelText("Valor"), { key: "Enter" });
    fireEvent.keyDown(screen.getByLabelText("Pagamento / Fonte"), { key: "Enter" });
    fireEvent.keyDown(screen.getByLabelText("Descrição"), { key: "a" });
    expect(onEnter).toHaveBeenCalledTimes(2);
  });

  it("copies and removes", () => {
    const { onDuplicate, onRemove } = renderRow(row());

    fireEvent.click(screen.getByRole("button", { name: "Copiar linha" }));
    fireEvent.click(screen.getByRole("button", { name: "Remover linha" }));
    expect(onDuplicate).toHaveBeenCalled();
    expect(onRemove).toHaveBeenCalled();
  });

  it("locks a saved row and marks a possible duplicate", () => {
    renderRow(row({ status: "success", isDuplicate: true }));

    expect(screen.getByLabelText("Descrição")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remover linha" })).toBeDisabled();
    expect(screen.getByLabelText("Salvo")).toBeInTheDocument();
    expect(screen.getByLabelText("Possível duplicata")).toBeInTheDocument();
  });

  it("shows the row error", () => {
    renderRow(row({ status: "error", error: "Informe a data." }));

    expect(screen.getByRole("alert")).toHaveTextContent("Informe a data.");
  });

  it.each([
    [0, "A definir"],
    [1, "1 pessoa"],
    [2, "2 pessoas"],
  ])("counts the %i people of a split in the Pessoa column", (count, text) => {
    const splits = Array.from({ length: count }, (_, i) => ({
      personId: `person-${i + 1}`,
      amount: "45,00",
      edited: false,
    }));
    renderRow(row({ payment: "card:card-1", splits }));

    expect(screen.getByText(text)).toBeInTheDocument();
  });
});
