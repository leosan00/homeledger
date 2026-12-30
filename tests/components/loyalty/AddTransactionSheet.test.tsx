/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AddTransactionSheet } from "@/components/loyalty/AddTransactionSheet";

beforeEach(() => {
  global.fetch = jest.fn(async (url: string) => ({
    ok: true,
    json: async () => (url === "/api/people" ? { people: [] } : {}),
  })) as unknown as typeof fetch;
});

function renderSheet(overrides: { onClose?: () => void; onSuccess?: () => void } = {}) {
  const onClose = overrides.onClose ?? jest.fn();
  const onSuccess = overrides.onSuccess ?? jest.fn();
  render(
    <AddTransactionSheet
      programId="p1"
      existingTransactions={[]}
      onClose={onClose}
      onSuccess={onSuccess}
    />,
  );
  return { onClose, onSuccess };
}

describe("AddTransactionSheet", () => {
  it("opens as a side panel titled Nova transação", () => {
    renderSheet();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Nova transação" })).toBeInTheDocument();
  });

  it("closes from Cancelar without saving", () => {
    const { onClose } = renderSheet();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onClose).toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalledWith("/api/loyalty/transactions", expect.anything());
  });

  it("saves the transaction for the program", async () => {
    const { onSuccess } = renderSheet();
    fireEvent.change(screen.getByLabelText("Pontos"), { target: { value: "1000" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    const [, init] = (global.fetch as jest.Mock).mock.calls.find(
      ([url]) => url === "/api/loyalty/transactions",
    );
    expect(JSON.parse(init.body)).toMatchObject({ programId: "p1", type: "EARN", points: 1000 });
  });
});
