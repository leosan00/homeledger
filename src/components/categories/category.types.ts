/** A category as `GET /api/categories` returns it. */
export type CategoryItem = {
  id: string;
  name: string;
  parentId: string | null;
  level: number;
  monthlyBudget?: number | null;
  createdAt: string;
};
