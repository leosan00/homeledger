"use client";

import { CreditCard } from "lucide-react";
import { CreditCardRefundForm } from "@/components/credit-cards/CreditCardRefundForm";
import { UnifiedTransactionForm } from "@/components/transactions/UnifiedTransactionForm";
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useBillData } from "@/hooks/useBillData";
import { formatAmountBR } from "@/lib/utils";
import { CardHeaderRow as BillCardHeaderRow } from "./BillCardHeaderRow";
import { BillHeader } from "./BillHeader";
import { CardInstallmentTable } from "./BillInstallmentTable";

export type { BillInstallmentItem } from "./BillView.types";

const CARD_SKELETONS = ["a", "b", "c"];

type BillViewProps = {
  initialPersonId?: string;
};

export function BillView({ initialPersonId = "" }: BillViewProps) {
  const now = new Date();
  const todayIso = now.toISOString().split("T")[0];
  const {
    year,
    month,
    bill,
    loading,
    people,
    categories,
    creditCards,
    expanded,
    allExpanded,
    toggleAll,
    paying,
    unpaying,
    showAdd,
    setShowAdd,
    setEditingPurchaseId,
    editingPurchase,
    deletingId,
    showAddRefund,
    setShowAddRefund,
    deletingRefundId,
    load,
    prev,
    next,
    deletePurchase,
    deleteRefund,
    payFatura,
    unpayFatura,
    toggleExpanded,
    personMap,
    categoryMap,
    openTotal,
  } = useBillData(initialPersonId);

  return (
    <div className="flex flex-col gap-5">
      {/* Add dialog */}
      <Sheet open={showAdd} onClose={() => setShowAdd(false)} title="Nova compra">
        <UnifiedTransactionForm
          people={people}
          categories={categories}
          creditCards={creditCards}
          allowedTypes={["credit"]}
          initialValues={{
            type: "credit",
            personId: initialPersonId,
            amount: "",
            date: todayIso,
            paymentMethod: "CREDIT_CARD",
            source: "SALARY",
            creditCardId: "",
            categoryId: "",
            description: "",
          }}
          onSuccess={() => {
            setShowAdd(false);
            load(year, month, initialPersonId);
          }}
          onCancel={() => setShowAdd(false)}
        />
      </Sheet>

      {/* Add refund dialog */}
      <Sheet open={showAddRefund} onClose={() => setShowAddRefund(false)} title="Novo estorno">
        <CreditCardRefundForm
          people={people}
          categories={categories}
          creditCards={creditCards}
          defaultPersonId={initialPersonId}
          onSuccess={() => {
            setShowAddRefund(false);
            load(year, month, initialPersonId);
          }}
          onCancel={() => setShowAddRefund(false)}
        />
      </Sheet>

      {/* Edit dialog */}
      <Sheet
        open={!!editingPurchase}
        onClose={() => setEditingPurchaseId(null)}
        title="Editar compra"
      >
        {editingPurchase && (
          <UnifiedTransactionForm
            people={people}
            categories={categories}
            creditCards={creditCards}
            editMode={{ purchaseId: editingPurchase.id }}
            initialValues={{
              type: "credit",
              personId: editingPurchase.personId,
              amount: formatAmountBR(editingPurchase.totalAmount),
              date: editingPurchase.purchaseDate.toString().split("T")[0],
              paymentMethod: "CREDIT_CARD",
              source: "SALARY",
              creditCardId: editingPurchase.creditCardId ?? "",
              categoryId: editingPurchase.categoryId ?? "",
              description: editingPurchase.description,
              billingMonth: editingPurchase.billingMonth ?? "",
            }}
            onSuccess={() => {
              setEditingPurchaseId(null);
              load(year, month, initialPersonId);
            }}
            onCancel={() => setEditingPurchaseId(null)}
          />
        )}
      </Sheet>

      <BillHeader
        year={year}
        month={month}
        cardCount={bill.length}
        openTotal={openTotal}
        allExpanded={allExpanded}
        onToggleAll={toggleAll}
        onPrev={prev}
        onNext={next}
        onNewPurchase={() => setShowAdd(true)}
        onNewRefund={() => setShowAddRefund(true)}
      />

      {loading && (
        <div className="flex flex-col gap-3" aria-busy="true">
          {CARD_SKELETONS.map((s) => (
            <Skeleton key={s} className="h-[68px] w-full rounded-xl" />
          ))}
        </div>
      )}

      {!loading && bill.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card py-16 text-center text-muted-foreground">
          <CreditCard className="h-10 w-10 opacity-25" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">Nenhuma fatura neste mês</p>
          <p className="text-xs">Tente outro mês ou remova o filtro de pessoa.</p>
        </div>
      )}

      {!loading && bill.length > 0 && (
        <div className="flex flex-col gap-3">
          {bill.map((entry) => {
            const isOpen = expanded.has(entry.card.id);
            return (
              <Collapsible
                key={entry.card.id}
                open={isOpen}
                onOpenChange={() => toggleExpanded(entry.card.id)}
              >
                <section
                  aria-label={entry.card.name}
                  className="overflow-hidden rounded-xl border border-border bg-card"
                >
                  <BillCardHeaderRow entry={entry} isOpen={isOpen} />
                  <CollapsibleContent>
                    <CardInstallmentTable
                      entry={entry}
                      year={year}
                      month={month}
                      personMap={personMap}
                      categoryMap={categoryMap}
                      showPerson={!initialPersonId}
                      onEdit={setEditingPurchaseId}
                      onDelete={deletePurchase}
                      deletingId={deletingId}
                      onDeleteRefund={deleteRefund}
                      deletingRefundId={deletingRefundId}
                      paying={paying.has(entry.card.id)}
                      unpaying={unpaying.has(entry.card.id)}
                      onPay={() => payFatura(entry.card.id, entry.installments)}
                      onUnpay={() => unpayFatura(entry.card.id, entry.installments)}
                    />
                  </CollapsibleContent>
                </section>
              </Collapsible>
            );
          })}
        </div>
      )}
    </div>
  );
}
