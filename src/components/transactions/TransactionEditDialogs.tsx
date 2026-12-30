"use client";

import { Sheet } from "@/components/ui/sheet";
import { formatAmountBR } from "@/lib/utils";
import { EditInstallmentForm } from "./EditInstallmentForm";
import type { Category, CreditCard, Installment, Person, Transaction } from "./types";
import { UnifiedTransactionForm } from "./UnifiedTransactionForm";
import { toBillingMonthValue } from "./unifiedTransactionForm/billing";

function toDateInput(date: Date | string): string {
  const d = new Date(date);
  return d.toISOString().split("T")[0];
}

function mapTransactionToInitialValues(transaction: Transaction) {
  return {
    type:
      transaction.type === "INCOME"
        ? ("income" as const)
        : transaction.type === "INVESTMENT"
          ? ("expense" as const)
          : ("expense" as const),
    personId: transaction.personId,
    amount: formatAmountBR(transaction.amount),
    date: toDateInput(transaction.date),
    paymentMethod: transaction.paymentMethod ?? "CASH",
    source: transaction.source ?? "SALARY",
    creditCardId: "",
    categoryId: transaction.categoryId ?? "",
    description: transaction.description,
  };
}

function mapPurchaseToInitialValues(purchase: Installment) {
  const totalAmount =
    purchase.purchaseTotalAmount ?? purchase.amount * (purchase.numberOfInstallments ?? 1);
  const purchaseDate = purchase.purchaseDate
    ? toDateInput(purchase.purchaseDate)
    : toDateInput(new Date(purchase.dueYear, purchase.dueMonth - 1, 1));
  return {
    type: "credit" as const,
    personId: purchase.personId ?? "",
    amount: formatAmountBR(totalAmount),
    date: purchaseDate,
    paymentMethod: "CASH",
    source: "SALARY",
    creditCardId: purchase.creditCardId ?? "",
    categoryId: purchase.categoryId ?? "",
    description: purchase.purchaseDescription ?? "",
    billingMonth: firstBillingMonthValue(purchase),
  };
}

/** Fatura of installment 1, derived from the row being edited. */
function firstBillingMonthValue(row: Installment): string {
  const absolute = row.dueYear * 12 + (row.dueMonth - 1) - (row.installmentNumber - 1);
  return toBillingMonthValue(Math.floor(absolute / 12), (absolute % 12) + 1);
}

export function EditTransactionDialog({
  transaction,
  people,
  categories,
  creditCards,
  onClose,
}: {
  transaction: Transaction | null;
  people: Person[];
  categories: Category[];
  creditCards: CreditCard[];
  onClose: () => void;
}) {
  return (
    <Sheet open={transaction !== null} onClose={onClose} title="Editar transação">
      {transaction && (
        <UnifiedTransactionForm
          people={people}
          categories={categories}
          creditCards={creditCards}
          editMode={{ transactionId: transaction.id }}
          initialValues={mapTransactionToInitialValues(transaction)}
          onSuccess={onClose}
          onCancel={onClose}
        />
      )}
    </Sheet>
  );
}

export function EditInstallmentDialog({
  installment,
  people,
  creditCards,
  onClose,
}: {
  installment: Installment | null;
  people: Person[];
  creditCards: CreditCard[];
  onClose: () => void;
}) {
  return (
    <Sheet open={installment !== null} onClose={onClose} title="Editar parcela">
      {installment && (
        <EditInstallmentForm
          installment={installment}
          people={people}
          creditCards={creditCards}
          onSuccess={onClose}
        />
      )}
    </Sheet>
  );
}

export function EditPurchaseDialog({
  purchase,
  people,
  categories,
  creditCards,
  onClose,
}: {
  purchase: Installment | null;
  people: Person[];
  categories: Category[];
  creditCards: CreditCard[];
  onClose: () => void;
}) {
  return (
    <Sheet open={purchase !== null} onClose={onClose} title="Editar compra">
      {purchase && (
        <UnifiedTransactionForm
          people={people}
          categories={categories}
          creditCards={creditCards}
          editMode={{ purchaseId: purchase.creditCardPurchaseId }}
          initialValues={mapPurchaseToInitialValues(purchase)}
          onSuccess={onClose}
          onCancel={onClose}
        />
      )}
    </Sheet>
  );
}
