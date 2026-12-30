/**
 * @jest-environment jsdom
 */

import { act, renderHook, waitFor } from "@testing-library/react";
import { toLedgerRows } from "@/components/transactions/ledgerRows";
import type { Installment, Transaction } from "@/components/transactions/types";
import { useLedgerActions } from "@/components/transactions/useLedgerActions";

const refresh = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const t: Transaction = {
  id: "t1",
  personId: "p1",
  type: "EXPENSE",
  amount: 10,
  date: "2026-12-01",
  description: "Pão",
  paymentMethod: "PIX",
};
const inst: Installment = {
  id: "i1",
  installmentNumber: 1,
  amount: 5,
  dueYear: 2026,
  dueMonth: 12,
  isPaid: false,
};
const [txRow, recurringRow, instRow] = toLedgerRows({
  transactions: [t, { ...t, id: "r1", isRecurring: true }],
  installments: [inst],
  categories: [],
  creditCards: [],
});

function setup() {
  const handlers = {
    onEdit: jest.fn(),
    onEditRecurring: jest.fn(),
    onEditInstallment: jest.fn(),
    onEditPurchase: jest.fn(),
  };
  const { result } = renderHook(() => useLedgerActions(handlers));
  return { result, handlers };
}

describe("useLedgerActions", () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
  });

  it("edits a transaction and deletes it through the expenses API", async () => {
    const { result, handlers } = setup();
    const [edit, del] = result.current.actionsFor(txRow);
    edit.onClick();
    expect(handlers.onEdit).toHaveBeenCalledWith(t);
    await act(async () => del.onClick());
    expect(global.fetch).toHaveBeenCalledWith("/api/expenses/t1", { method: "DELETE" });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("routes a recurring row to the rule editor and its API", async () => {
    const { result, handlers } = setup();
    const [edit, del] = result.current.actionsFor(recurringRow);
    edit.onClick();
    expect(handlers.onEditRecurring).toHaveBeenCalled();
    await act(async () => del.onClick());
    expect(global.fetch).toHaveBeenCalledWith("/api/recurring-transactions/r1", {
      method: "DELETE",
    });
  });

  it("gives installments their own actions", () => {
    const { result, handlers } = setup();
    const items = result.current.actionsFor(instRow);
    expect(items.map((i) => i.label)).toEqual([
      "Editar parcela",
      "Editar compra",
      "Marcar pago",
      "Excluir",
    ]);
    items[1].onClick();
    expect(handlers.onEditPurchase).toHaveBeenCalledWith(inst);
  });

  it("reports the busy row while a delete is in flight", async () => {
    let resolve: (v: unknown) => void = () => {};
    global.fetch = jest.fn(() => new Promise((r) => (resolve = r))) as jest.Mock;
    const { result } = setup();
    act(() => {
      result.current.actionsFor(txRow)[1].onClick();
    });
    expect(result.current.busyKey).toBe("transaction:t1");
    await act(async () => resolve({ ok: true, json: async () => ({}) }));
    expect(result.current.busyKey).toBeNull();
  });
});
