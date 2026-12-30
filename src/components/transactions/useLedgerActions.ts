"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { buildInstallmentRowActions } from "@/components/monthly-view/installmentRowActions";
import { buildRowActions } from "@/components/monthly-view/rowActions";
import { useInstallmentActions } from "@/hooks/useInstallmentActions";
import type { LedgerAction } from "./ledger/types";
import type { LedgerRow } from "./ledgerRows";
import type { Installment, Transaction } from "./types";

type Handlers = {
  onEdit: (t: Transaction) => void;
  onEditRecurring: (t: Transaction) => void;
  onEditInstallment: (i: Installment) => void;
  onEditPurchase: (i: Installment) => void;
};

/** Menu items for any list row, plus which row has a request in flight. */
export function useLedgerActions(handlers: Handlers) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { loadingId, handleDelete: deleteInstallment, handleMarkPaid } = useInstallmentActions();

  async function deleteTransaction(id: string, isRecurring?: boolean) {
    setDeletingId(id);
    const url = isRecurring ? `/api/recurring-transactions/${id}` : `/api/expenses/${id}`;
    const res = await fetch(url, { method: "DELETE" });
    setDeletingId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Falha ao excluir.");
      return;
    }
    router.refresh();
    toast.success(isRecurring ? "Recorrente removido." : "Transação excluída.");
  }

  function actionsFor(row: LedgerRow): LedgerAction[] {
    if (row.kind === "installment") {
      return buildInstallmentRowActions({
        inst: row.source,
        loadingId,
        handleDelete: deleteInstallment,
        handleMarkPaid,
        onEditInstallment: handlers.onEditInstallment,
        onEditPurchase: handlers.onEditPurchase,
      });
    }
    const t = row.source;
    return buildRowActions({
      t,
      deletingId,
      handleDelete: deleteTransaction,
      onEdit: () => handlers.onEdit(t),
      onEditRecurring: () => handlers.onEditRecurring(t),
    });
  }

  const busyKey = deletingId
    ? `transaction:${deletingId}`
    : loadingId
      ? `installment:${loadingId}`
      : null;

  return { actionsFor, busyKey };
}
