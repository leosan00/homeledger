import { updateCreditCardUseCase } from "../../../src/application/use-cases/UpdateCreditCardUseCase";
import type { CreditCardRecord } from "../../../src/domain/entities/CreditCard";
import type { ICreditCardRepository } from "../../../src/domain/repositories/ICreditCardRepository";

const existing: CreditCardRecord = {
  id: "card-1",
  name: "Nubank",
  closureDay: 25,
  dueDayOfMonth: 10,
  color: "#0b6544",
  loyaltyProgramId: null,
  pointsPerDollar: null,
  createdAt: new Date(),
};

function makeRepo(found: CreditCardRecord | null = existing): ICreditCardRepository {
  return {
    save: jest.fn(),
    update: jest.fn().mockImplementation(async (card) => ({ ...card, createdAt: new Date() })),
    findById: jest.fn().mockResolvedValue(found),
    findAll: jest.fn(),
    delete: jest.fn(),
    hasPurchases: jest.fn(),
  };
}

const input = {
  id: "card-1",
  name: "Nubank Ultravioleta",
  closureDay: 28,
  dueDayOfMonth: 5,
};

describe("updateCreditCardUseCase", () => {
  it("updates the color and loyalty program", async () => {
    const repo = makeRepo();
    const result = await updateCreditCardUseCase(
      { ...input, color: "#1d4f91", loyaltyProgramId: "prog-1", pointsPerDollar: 2.2 },
      repo,
    );
    expect(repo.update).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Nubank Ultravioleta",
        color: "#1d4f91",
        loyaltyProgramId: "prog-1",
        pointsPerDollar: 2.2,
      }),
    );
    expect(result.color).toBe("#1d4f91");
  });

  it("clears the loyalty program when none is given", async () => {
    const repo = makeRepo({ ...existing, loyaltyProgramId: "prog-1", pointsPerDollar: 1 });
    await updateCreditCardUseCase({ ...input, loyaltyProgramId: null }, repo);
    expect(repo.update).toHaveBeenCalledWith(
      expect.objectContaining({ loyaltyProgramId: null, pointsPerDollar: null }),
    );
  });

  it("keeps the current color and loyalty program when the request leaves them out", async () => {
    const repo = makeRepo({
      ...existing,
      color: "#6b2fa8",
      loyaltyProgramId: "prog-1",
      pointsPerDollar: 1,
    });
    await updateCreditCardUseCase(input, repo);
    expect(repo.update).toHaveBeenCalledWith(
      expect.objectContaining({ color: "#6b2fa8", loyaltyProgramId: "prog-1", pointsPerDollar: 1 }),
    );
  });

  it("throws when the card does not exist", async () => {
    const repo = makeRepo(null);
    await expect(updateCreditCardUseCase(input, repo)).rejects.toThrow("Credit card not found");
    expect(repo.update).not.toHaveBeenCalled();
  });
});
