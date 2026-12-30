"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { TablePagination } from "@/components/ui/table-pagination";
import { usePagination } from "@/lib/pagination";
import { AddTransactionSheet } from "./AddTransactionSheet";
import { EditTransactionModal } from "./EditTransactionModal";
import { LoyaltyProgramHeader } from "./LoyaltyProgramHeader";
import { LoyaltyProgramSummary } from "./LoyaltyProgramSummary";
import { SortIndicator, TransactionCardList, TransactionRow } from "./LoyaltyTransactionRow";
import type { Transaction } from "./loyaltyFormat";

type Summary = {
  currentBalance: number;
  totalInvested: number;
  avgCostPer1kPoints: number;
  totalValueRedeemed: number;
  totalExpired: number;
  overallRoi: number | null;
  currentLotsPoints: number;
  currentLotsCostBrl: number;
  avgRedeemValuePer1k: number | null;
};

type Program = {
  id: string;
  name: string;
  type: string;
  color: string;
  referenceMinPer1kBrl: number | null;
  referenceMaxPer1kBrl: number | null;
};

type Props = {
  program: Program;
  report: {
    summary: Summary;
    transactions: Transaction[];
  };
  defaultPersonId?: string;
};

type SortKey = "date" | "expiresAt";
type SortDir = "asc" | "desc";

export function LoyaltyProgramDetail({ program, report, defaultPersonId = "" }: Props) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const { summary, transactions } = report;

  async function handleDelete(tx: Transaction) {
    setDeletingId(tx.id);
    const isTransfer = tx.type === "TRANSFER_IN" || tx.type === "TRANSFER_OUT";
    const url = isTransfer
      ? `/api/loyalty/transfers/${tx.transferId}`
      : `/api/loyalty/transactions/${tx.id}`;
    const res = await fetch(url, { method: "DELETE" });
    setDeletingId(null);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      toast.error(data.error ?? "Falha ao excluir.");
      return;
    }
    router.refresh();
    toast.success(isTransfer ? "Transferência excluída." : "Transação excluída.");
  }

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  const sorted = [...transactions].sort((a, b) => {
    const aVal = sortKey === "expiresAt" ? (a.expiresAt ?? "") : a.date;
    const bVal = sortKey === "expiresAt" ? (b.expiresAt ?? "") : b.date;
    const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortDir === "asc" ? cmp : -cmp;
  });
  const pagination = usePagination(sorted);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5">
        <LoyaltyProgramHeader
          program={program}
          balance={summary.currentBalance}
          summary={summary}
          onNewTransaction={() => setShowModal(true)}
        />
        <LoyaltyProgramSummary summary={summary} />
      </div>

      {showModal && (
        <AddTransactionSheet
          programId={program.id}
          defaultPersonId={defaultPersonId}
          existingTransactions={transactions}
          onClose={() => setShowModal(false)}
          onSuccess={() => {
            setShowModal(false);
            router.refresh();
          }}
        />
      )}
      {editingTx && (
        <EditTransactionModal
          tx={editingTx}
          existingTransactions={transactions}
          onClose={() => setEditingTx(null)}
          onSuccess={() => {
            setEditingTx(null);
            router.refresh();
          }}
        />
      )}

      {/* Transaction list */}
      <div className="flex flex-col gap-2">
        <h2 className="m-0 text-base font-semibold tracking-tight">Transações</h2>
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            Nenhuma transação registrada.
          </p>
        ) : (
          <>
            <div className="hidden md:block rounded-xl border overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                      <button
                        type="button"
                        onClick={() => handleSort("date")}
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        Data <SortIndicator active={sortKey === "date"} dir={sortDir} />
                      </button>
                    </th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Tipo</th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">
                      Pontos
                    </th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">
                      Valor do milheiro (Custo/1k PTS)
                    </th>
                    <th className="text-right px-4 py-3 font-medium text-muted-foreground">ROI</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                      <button
                        type="button"
                        onClick={() => handleSort("expiresAt")}
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        Expiração <SortIndicator active={sortKey === "expiresAt"} dir={sortDir} />
                      </button>
                    </th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">
                      Descrição
                    </th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {pagination.rows.map((tx) => (
                    <TransactionRow
                      key={tx.id}
                      tx={tx}
                      deletingId={deletingId}
                      onEdit={setEditingTx}
                      onDelete={handleDelete}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <TransactionCardList
              transactions={pagination.rows}
              sortKey={sortKey}
              sortDir={sortDir}
              onSortKeyChange={(key) => {
                setSortKey(key);
                setSortDir("desc");
              }}
              onToggleSortDir={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
              deletingId={deletingId}
              onEdit={setEditingTx}
              onDelete={handleDelete}
            />
            <TablePagination {...pagination} />
          </>
        )}
      </div>
    </div>
  );
}
