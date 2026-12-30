/** A merchant the app remembers as belonging to a category (an automatic categorization rule). */
export interface MerchantHistoryRecord {
  merchantKey: string;
  categoryId: string;
  usageCount: number;
}

export interface IMerchantHistoryRepository {
  listByCategories(categoryIds: string[]): Promise<MerchantHistoryRecord[]>;
  /** Stops suggesting a category for this merchant. Unknown keys are ignored. */
  forget(merchantKey: string): Promise<void>;
}
