import type { CategoryRecord } from "../repositories/ICategoryRepository";

export function canDeleteCategory(categoryId: string, categories: CategoryRecord[]): boolean {
  return !categories.some((c) => c.parentId === categoryId);
}

export function isLeafCategory(categoryId: string, categories: CategoryRecord[]): boolean {
  return canDeleteCategory(categoryId, categories);
}

export function validateExpenseCategory(
  categoryId: string | null,
  categories: CategoryRecord[],
): void {
  if (categoryId === null) return;

  const category = categories.find((c) => c.id === categoryId);
  if (!category) throw new Error("Category not found");

  if (!isLeafCategory(categoryId, categories)) {
    throw new Error("Expense must use the most specific category");
  }
}

export function validateIncomeCategory(
  categoryId: string | null,
  categories: CategoryRecord[],
): void {
  if (categoryId === null) return;

  const category = categories.find((c) => c.id === categoryId);
  if (!category) throw new Error("Category not found");

  if (!isLeafCategory(categoryId, categories)) {
    throw new Error("Income must use the most specific category");
  }
}

export function validateInvestmentCategory(categoryId: string, categories: CategoryRecord[]): void {
  const category = categories.find((c) => c.id === categoryId);
  if (!category) throw new Error("Category not found");

  if (!isLeafCategory(categoryId, categories)) {
    throw new Error("Investment must use the most specific category");
  }
}

/** The category's id and every descendant's, at any depth (a cycle is not followed twice). */
export function descendantIds(
  categoryId: string,
  categories: { id: string; parentId: string | null }[],
): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  const stack = [categoryId];
  while (stack.length > 0) {
    const id = stack.pop() as string;
    if (seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    for (const c of categories) if (c.parentId === id) stack.push(c.id);
  }
  return ids;
}
