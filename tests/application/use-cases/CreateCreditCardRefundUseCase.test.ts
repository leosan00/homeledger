import { createCreditCardRefundUseCase } from "../../../src/application/use-cases/CreateCreditCardRefundUseCase";
import type { CreditCardRecord } from "../../../src/domain/entities/CreditCard";
import type { ICreditCardRefundRepository } from "../../../src/domain/repositories/ICreditCardRefundRepository";
import type { ICreditCardRepository } from "../../../src/domain/repositories/ICreditCardRepository";

const CARD: CreditCardRecord = {
  id: "card-1",
  name: "Nubank",
  closureDay: 10,
  dueDayOfMonth: 17,
  color: "#0b6544",
  loyaltyProgramId: null,
  pointsPerDollar: null,
  createdAt: new Date(),
};

const BASE_INPUT = {
  id: "refund-1",
  creditCardId: "card-1",
  personId: "person-1",
  description: "Estorno loja X",
  amount: 100,
  categoryId: null,
  source: "MANUAL" as const,
  billingMonth: { year: 2026, month: 6 },
};

function makeCardRepo(card: CreditCardRecord | null): ICreditCardRepository {
  return {
    findById: jest.fn().mockResolvedValue(card),
    save: jest.fn(),
    update: jest.fn(),
    findAll: jest.fn(),
    delete: jest.fn(),
    hasPurchases: jest.fn(),
  };
}

function makeRefundRepo(): ICreditCardRefundRepository {
  return {
    save: jest
      .fn()
      .mockImplementation((refund) => Promise.resolve({ ...refund, createdAt: new Date() })),
    findByMonth: jest.fn(),
    findByPersonAndMonth: jest.fn(),
    findById: jest.fn(),
    deleteById: jest.fn(),
  };
}

describe("createCreditCardRefundUseCase", () => {
  it("persists the refund on the billing month the user picked", async () => {
    const refundRepo = makeRefundRepo();

    const result = await createCreditCardRefundUseCase(
      { ...BASE_INPUT, refundDate: new Date("2026-05-04T12:00:00Z") },
      refundRepo,
      makeCardRepo(CARD),
    );

    expect(refundRepo.save).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ dueYear: 2026, dueMonth: 6, amount: 100 });
  });

  it("requires a billing month: the card's closing day is not used", async () => {
    const refundRepo = makeRefundRepo();

    await expect(
      createCreditCardRefundUseCase(
        { ...BASE_INPUT, billingMonth: undefined, refundDate: new Date("2026-05-10T12:00:00Z") },
        refundRepo,
        makeCardRepo(CARD),
      ),
    ).rejects.toThrow("Billing month is required");
    expect(refundRepo.save).not.toHaveBeenCalled();
  });

  it("throws when the credit card is not found", async () => {
    const cardRepo = makeCardRepo(null);
    const refundRepo = makeRefundRepo();

    await expect(
      createCreditCardRefundUseCase(
        { ...BASE_INPUT, refundDate: new Date("2026-05-04") },
        refundRepo,
        cardRepo,
      ),
    ).rejects.toThrow("Credit card not found");
    expect(refundRepo.save).not.toHaveBeenCalled();
  });

  it("propagates domain validation errors without persisting", async () => {
    const cardRepo = makeCardRepo(CARD);
    const refundRepo = makeRefundRepo();

    await expect(
      createCreditCardRefundUseCase(
        { ...BASE_INPUT, amount: 0, refundDate: new Date("2026-05-04") },
        refundRepo,
        cardRepo,
      ),
    ).rejects.toThrow("Amount must be positive");
    expect(refundRepo.save).not.toHaveBeenCalled();
  });
});
