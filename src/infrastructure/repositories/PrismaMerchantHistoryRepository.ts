import type { PrismaClient } from "@prisma/client";
import type {
  IMerchantHistoryRepository,
  MerchantHistoryRecord,
} from "../../domain/repositories/IMerchantHistoryRepository";

export class PrismaMerchantHistoryRepository implements IMerchantHistoryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listByCategories(categoryIds: string[]): Promise<MerchantHistoryRecord[]> {
    const rows = await this.prisma.merchantCategoryHistory.findMany({
      where: { categoryId: { in: categoryIds } },
      select: { merchantKey: true, categoryId: true, usageCount: true },
    });
    return rows;
  }

  async forget(merchantKey: string): Promise<void> {
    await this.prisma.merchantCategoryHistory.deleteMany({ where: { merchantKey } });
  }
}
