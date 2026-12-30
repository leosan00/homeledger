import { type CreditCardRecord, createCreditCard } from "../../domain/entities/CreditCard";
import type { ICreditCardRepository } from "../../domain/repositories/ICreditCardRepository";

type Input = {
  id: string;
  name: string;
  closureDay?: number | null;
  dueDayOfMonth?: number | null;
  color?: string;
  loyaltyProgramId?: string | null;
  pointsPerDollar?: number | null;
};

export async function updateCreditCardUseCase(
  input: Input,
  repo: ICreditCardRepository,
): Promise<CreditCardRecord> {
  const existing = await repo.findById(input.id);
  if (!existing) throw new Error("Credit card not found");
  // Fields the request leaves out keep their current value; null clears the loyalty program.
  const keepsLoyalty = input.loyaltyProgramId === undefined;
  const card = createCreditCard({
    ...input,
    color: input.color ?? existing.color,
    loyaltyProgramId: keepsLoyalty ? existing.loyaltyProgramId : input.loyaltyProgramId,
    pointsPerDollar: keepsLoyalty ? existing.pointsPerDollar : (input.pointsPerDollar ?? null),
  });
  return repo.update(card);
}
