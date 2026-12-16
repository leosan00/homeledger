import { PrismaCreditCardRefundRepository } from "../../../src/infrastructure/repositories/PrismaCreditCardRefundRepository";
import { PrismaTransactionRepository } from "../../../src/infrastructure/repositories/PrismaTransactionRepository";

it("reads only expense transactions, of every period", async () => {
  const findMany = jest.fn().mockResolvedValue([]);

  await new PrismaTransactionRepository({ transaction: { findMany } } as never).findAllExpenses();

  expect(findMany).toHaveBeenCalledWith({ where: { type: "EXPENSE" } });
});

it("reads refunds of every period", async () => {
  const findMany = jest.fn().mockResolvedValue([]);

  await new PrismaCreditCardRefundRepository({ creditCardRefund: { findMany } } as never).findAll();

  expect(findMany).toHaveBeenCalledWith();
});
