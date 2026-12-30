import { buildInstallmentRowActions } from "@/components/monthly-view/installmentRowActions";
import type { Installment } from "@/components/transactions/types";

const inst: Installment = {
  id: "inst-1",
  installmentNumber: 2,
  amount: 50,
  dueYear: 2026,
  dueMonth: 12,
  isPaid: false,
};

function build(i: Installment, loadingId: string | null = null) {
  const handlers = {
    handleDelete: jest.fn(),
    handleMarkPaid: jest.fn(),
    onEditInstallment: jest.fn(),
    onEditPurchase: jest.fn(),
  };
  return { items: buildInstallmentRowActions({ inst: i, loadingId, ...handlers }), handlers };
}

describe("buildInstallmentRowActions", () => {
  it("offers edit, edit purchase, mark paid and delete for an unpaid installment", () => {
    const { items } = build(inst);
    expect(items.map((i) => i.label)).toEqual([
      "Editar parcela",
      "Editar compra",
      "Marcar pago",
      "Excluir",
    ]);
    expect(items[3].variant).toBe("destructive");
  });

  it("hides mark paid once paid", () => {
    const { items } = build({ ...inst, isPaid: true });
    expect(items.map((i) => i.label)).not.toContain("Marcar pago");
  });

  it("routes each action to its handler", () => {
    const { items, handlers } = build(inst);
    for (const item of items) item.onClick();
    expect(handlers.onEditInstallment).toHaveBeenCalledWith(inst);
    expect(handlers.onEditPurchase).toHaveBeenCalledWith(inst);
    expect(handlers.handleMarkPaid).toHaveBeenCalledWith("inst-1");
    expect(handlers.handleDelete).toHaveBeenCalledWith("inst-1");
  });

  it("shows progress labels while the row is busy", () => {
    const { items } = build(inst, "inst-1");
    expect(items.map((i) => i.label)).toEqual(expect.arrayContaining(["Salvando…", "Excluindo…"]));
  });

  it("omits edit actions without handlers", () => {
    const items = buildInstallmentRowActions({
      inst,
      loadingId: null,
      handleDelete: jest.fn(),
      handleMarkPaid: jest.fn(),
    });
    expect(items.map((i) => i.label)).toEqual(["Marcar pago", "Excluir"]);
  });
});
