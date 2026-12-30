/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { CreditCardForm } from "@/components/credit-cards/CreditCardForm";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const programs = [
  { id: "prog-1", name: "Smiles" },
  { id: "prog-2", name: "Livelo" },
];

const card = {
  id: "card-1",
  name: "Nubank",
  closureDay: 28,
  dueDayOfMonth: 5,
  color: "#6b2fa8",
  loyaltyProgramId: "prog-1",
  pointsPerDollar: 1,
};

function renderForm(props: Partial<React.ComponentProps<typeof CreditCardForm>> = {}) {
  const onSaved = jest.fn();
  render(
    <CreditCardForm loyaltyPrograms={programs} onSaved={onSaved} onCancel={jest.fn()} {...props} />,
  );
  return { onSaved };
}

function lastBody() {
  const calls = (global.fetch as jest.Mock).mock.calls;
  return JSON.parse(calls[calls.length - 1][1].body);
}

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
  jest.clearAllMocks();
});

describe("CreditCardForm", () => {
  it("has no closure rules, only optional days", () => {
    renderForm();
    expect(screen.queryByRole("button", { name: "Variável" })).toBeNull();
    expect(screen.queryByLabelText(/mês anterior|mês seguinte/)).toBeNull();
    expect((screen.getByLabelText("Dia de fechamento") as HTMLInputElement).required).toBe(false);
    expect((screen.getByLabelText("Dia de vencimento") as HTMLInputElement).required).toBe(false);
  });

  it("saves a card with only a name, without days", async () => {
    const { onSaved } = renderForm();
    fireEvent.change(screen.getByLabelText("Nome do cartão"), { target: { value: "XP" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(lastBody()).toMatchObject({ name: "XP", closureDay: null, dueDayOfMonth: null });
  });

  it("enables points per dollar only once a loyalty program is picked", () => {
    renderForm();
    const points = screen.getByLabelText("Pontos por US$") as HTMLInputElement;
    expect(points.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Programa de milhas"), { target: { value: "prog-2" } });
    expect(points.disabled).toBe(false);
  });

  it("creates a card with its color and loyalty program", async () => {
    const { onSaved } = renderForm();
    fireEvent.change(screen.getByLabelText("Nome do cartão"), { target: { value: "Itaú Azul" } });
    fireEvent.change(screen.getByLabelText("Dia de fechamento"), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText("Dia de vencimento"), { target: { value: "10" } });
    fireEvent.click(screen.getByLabelText("Azul"));
    fireEvent.change(screen.getByLabelText("Programa de milhas"), { target: { value: "prog-2" } });
    fireEvent.change(screen.getByLabelText("Pontos por US$"), { target: { value: "2,2" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe("/api/credit-cards");
    expect(lastBody()).toEqual({
      name: "Itaú Azul",
      closureDay: 3,
      dueDayOfMonth: 10,
      color: "#1d4f91",
      loyaltyProgramId: "prog-2",
      pointsPerDollar: 2.2,
    });
    expect(toast.success).toHaveBeenCalledWith("Cartão criado com sucesso.");
  });

  it("clears the points when the loyalty program is removed", async () => {
    const { onSaved } = renderForm({ card });
    fireEvent.change(screen.getByLabelText("Programa de milhas"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe("/api/credit-cards/card-1");
    expect(lastBody()).toMatchObject({ loyaltyProgramId: null, pointsPerDollar: null });
    expect(toast.success).toHaveBeenCalledWith("Cartão atualizado.");
  });

  it("starts from the card being edited", () => {
    renderForm({ card });
    expect((screen.getByLabelText("Nome do cartão") as HTMLInputElement).value).toBe("Nubank");
    expect((screen.getByLabelText("Roxo") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Pontos por US$") as HTMLInputElement).value).toBe("1");
  });
});
