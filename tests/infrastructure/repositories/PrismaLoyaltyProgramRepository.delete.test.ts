import type { PrismaClient } from "@prisma/client";
import { PrismaLoyaltyProgramRepository } from "../../../src/infrastructure/repositories/PrismaLoyaltyProgramRepository";

describe("PrismaLoyaltyProgramRepository.delete", () => {
  it("clears the program and its points rate from every linked card before deleting it", async () => {
    const tx = {
      creditCard: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      loyaltyProgram: { delete: jest.fn().mockResolvedValue({}) },
    };
    const prisma = {
      $transaction: jest.fn((fn: (t: typeof tx) => Promise<unknown>) => fn(tx)),
    };
    const repo = new PrismaLoyaltyProgramRepository(prisma as unknown as PrismaClient);

    await repo.delete("prog-1");

    expect(tx.creditCard.updateMany).toHaveBeenCalledWith({
      where: { loyaltyProgramId: "prog-1" },
      data: { loyaltyProgramId: null, pointsPerDollar: null },
    });
    expect(tx.loyaltyProgram.delete).toHaveBeenCalledWith({ where: { id: "prog-1" } });
    expect(tx.creditCard.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      tx.loyaltyProgram.delete.mock.invocationCallOrder[0],
    );
  });
});
