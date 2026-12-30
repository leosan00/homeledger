/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NewTransactionSheet } from "@/components/transactions/NewTransactionSheet";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/components/ui/category-combobox", () => ({ CategoryCombobox: () => null }));
jest.mock("@/components/ui/date-picker", () => ({ DatePicker: () => null }));
jest.mock("@/components/ui/currency-input", () => ({
  CurrencyInput: ({
    onChange,
    ...props
  }: React.InputHTMLAttributes<HTMLInputElement> & { onChange?: (v: string) => void }) => (
    <input {...props} onChange={(e) => onChange?.(e.target.value)} />
  ),
}));
jest.mock("@/hooks/useDuplicateCheck", () => ({ useDuplicateCheck: () => null }));
jest.mock("@/hooks/useCreditCardDuplicateCheck", () => ({
  useCreditCardDuplicateCheck: () => null,
}));
jest.mock("@/hooks/useCrossEntityDuplicateCheck", () => ({
  useCrossEntityDuplicateCheck: () => null,
}));

const people = [{ id: "p1", name: "Alice" }];

function renderSheet(onClose = jest.fn()) {
  render(
    <NewTransactionSheet
      open
      onClose={onClose}
      people={people}
      categories={[]}
      creditCards={[]}
      defaultPersonId="p1"
    />,
  );
  return onClose;
}

function fillExpense() {
  fireEvent.change(screen.getByLabelText("Valor"), { target: { value: "10,00" } });
}

describe("NewTransactionSheet", () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
  });

  it("starts on Despesa with one type toggle for all four kinds", () => {
    renderSheet();
    const group = screen.getByRole("group", { name: "Tipo" });
    expect(group.querySelectorAll("button")).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Despesa" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
    expect(screen.getByLabelText("Forma de Pagamento")).toBeInTheDocument();
  });

  it("switches to the investment form", () => {
    renderSheet();
    fireEvent.click(screen.getByRole("button", { name: "Investimento" }));
    expect(screen.queryByLabelText("Forma de Pagamento")).toBeNull();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeInTheDocument();
    expect(document.getElementById("inv-amount")).not.toBeNull();
  });

  it("closes after a plain save", async () => {
    const onClose = renderSheet();
    fillExpense();
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("stays open after save-and-add-another", async () => {
    const onClose = renderSheet();
    fillExpense();
    fireEvent.click(screen.getByRole("button", { name: "Salvar e adicionar outra" }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
  });
});
