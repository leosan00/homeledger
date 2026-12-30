export type Person = { id: string; name: string };
export type Category = { id: string; name: string; parentId: string | null };
export type CreditCard = {
  id: string;
  name: string;
  closureDay: number | null;
};

export type Transaction = {
  id: string;
  personId: string;
  type: "INCOME" | "EXPENSE" | "INVESTMENT";
  amount: number;
  date: Date | string;
  description: string;
  paymentMethod: string;
  categoryId?: string | null;
  source?: string | null;
  /** A projection of a recurring rule, not a stored transaction. */
  isRecurring?: boolean;
};

export type Installment = {
  id: string;
  installmentNumber: number;
  amount: number;
  dueYear: number;
  dueMonth: number;
  isPaid: boolean;
  creditCardPurchaseId?: string;
  personId?: string;
  categoryId?: string | null;
  purchaseDescription?: string;
  purchaseDate?: Date | string;
  numberOfInstallments?: number;
  creditCardId?: string | null;
  purchaseTotalAmount?: number;
};
