import { createCreditCardUseCase } from "../../../src/application/use-cases/CreateCreditCardUseCase";
import type { CreditCardRecord } from "../../../src/domain/entities/CreditCard";
import type { ICreditCardRepository } from "../../../src/domain/repositories/ICreditCardRepository";

function makeRepo(overrides: Partial<ICreditCardRepository> = {}): ICreditCardRepository {
  return {
    save: jest.fn().mockResolvedValue({
      id: "card-1",
      name: "Nubank",
      closureDay: 25,
      dueDayOfMonth: 10,
      createdAt: new Date(),
    } as CreditCardRecord),
    update: jest.fn(),
    findById: jest.fn(),
    findAll: jest.fn(),
    delete: jest.fn(),
    hasPurchases: jest.fn(),
    ...overrides,
  };
}

describe("createCreditCardUseCase", () => {
  it("saves and returns the card", async () => {
    const repo = makeRepo();
    const result = await createCreditCardUseCase(
      {
        name: "Nubank",
        closureDay: 25,
        dueDayOfMonth: 10,
      },
      repo,
    );
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(result.name).toBe("Nubank");
  });

  it("throws when domain validation fails", async () => {
    const repo = makeRepo();
    await expect(
      createCreditCardUseCase(
        {
          name: "",
          closureDay: 25,
          dueDayOfMonth: 10,
        },
        repo,
      ),
    ).rejects.toThrow("Name is required");
    expect(repo.save).not.toHaveBeenCalled();
  });

  it("passes the color and loyalty program to the repository", async () => {
    const repo = makeRepo();
    await createCreditCardUseCase(
      {
        name: "Nubank",
        closureDay: 25,
        dueDayOfMonth: 10,
        color: "#6b2fa8",
        loyaltyProgramId: "prog-1",
        pointsPerDollar: 1.5,
      },
      repo,
    );
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        color: "#6b2fa8",
        loyaltyProgramId: "prog-1",
        pointsPerDollar: 1.5,
      }),
    );
  });
});
