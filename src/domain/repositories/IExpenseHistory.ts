import type { CreditCardRefundRecord } from "./ICreditCardRefundRepository";
import type { TransactionRecord } from "./ITransactionRepository";

/** Reads across every period, which only the search needs. */
export interface ITransactionHistory {
  findAllExpenses(): Promise<TransactionRecord[]>;
}

export interface IRefundHistory {
  findAll(): Promise<CreditCardRefundRecord[]>;
}
