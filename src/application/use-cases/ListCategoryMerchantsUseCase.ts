import type { ICategoryRepository } from "../../domain/repositories/ICategoryRepository";
import type {
  IMerchantHistoryRepository,
  MerchantHistoryRecord,
} from "../../domain/repositories/IMerchantHistoryRepository";
import { descendantIds } from "../../domain/services/CategoryTree";

/** Merchants remembered for a category and for all of its descendants. */
export async function listCategoryMerchantsUseCase(
  categoryId: string,
  categories: ICategoryRepository,
  history: IMerchantHistoryRepository,
): Promise<MerchantHistoryRecord[]> {
  const all = await categories.findAll();
  if (!all.some((c) => c.id === categoryId)) throw new Error("Category not found");

  const merchants = await history.listByCategories(descendantIds(categoryId, all));
  return [...merchants].sort((a, b) => b.usageCount - a.usageCount);
}
