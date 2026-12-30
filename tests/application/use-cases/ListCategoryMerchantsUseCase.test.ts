import { listCategoryMerchantsUseCase } from "../../../src/application/use-cases/ListCategoryMerchantsUseCase";
import type {
  CategoryRecord,
  ICategoryRepository,
} from "../../../src/domain/repositories/ICategoryRepository";
import type { IMerchantHistoryRepository } from "../../../src/domain/repositories/IMerchantHistoryRepository";

const category = (overrides: Partial<CategoryRecord>): CategoryRecord => ({
  id: "root",
  name: "Alimentação",
  parentId: null,
  level: 0,
  householdId: "default",
  createdAt: new Date(),
  ...overrides,
});

const categories = [
  category({}),
  category({ id: "mercado", name: "Mercado", parentId: "root", level: 1 }),
  category({ id: "padaria", name: "Padaria", parentId: "root", level: 1 }),
  category({ id: "other", name: "Transporte" }),
  category({ id: "doces", name: "Doces", parentId: "padaria", level: 2 }),
];

const categoryRepo = { findAll: async () => categories } as unknown as ICategoryRepository;

function historyRepo(): IMerchantHistoryRepository & { listByCategories: jest.Mock } {
  return {
    listByCategories: jest.fn(async () => [
      { merchantKey: "carrefour", categoryId: "mercado", usageCount: 3 },
      { merchantKey: "padaria real", categoryId: "padaria", usageCount: 7 },
    ]),
    forget: jest.fn(),
  };
}

describe("listCategoryMerchantsUseCase", () => {
  it("lists the merchants remembered for a group and all of its descendants, most used first", async () => {
    const history = historyRepo();
    const result = await listCategoryMerchantsUseCase("root", categoryRepo, history);

    expect(history.listByCategories).toHaveBeenCalledWith(
      expect.arrayContaining(["root", "mercado", "padaria", "doces"]),
    );
    expect(history.listByCategories.mock.calls[0][0]).toHaveLength(4);
    expect(result.map((m) => m.merchantKey)).toEqual(["padaria real", "carrefour"]);
  });

  it("lists only the subcategory's own merchants for a subcategory", async () => {
    const history = historyRepo();
    await listCategoryMerchantsUseCase("mercado", categoryRepo, history);
    expect(history.listByCategories).toHaveBeenCalledWith(["mercado"]);
  });

  it("throws when the category does not exist", async () => {
    await expect(
      listCategoryMerchantsUseCase("missing", categoryRepo, historyRepo()),
    ).rejects.toThrow("Category not found");
  });
});
