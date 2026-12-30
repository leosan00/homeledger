import { type CreditCardRecord, createCreditCard } from "../../domain/entities/CreditCard";
import type { ICreditCardRepository } from "../../domain/repositories/ICreditCardRepository";

type Input = {
  name: string;
  closureDay?: number | null;
  dueDayOfMonth?: number | null;
  color?: string;
  loyaltyProgramId?: string | null;
  pointsPerDollar?: number | null;
};

export async function createCreditCardUseCase(
  input: Input,
  repo: ICreditCardRepository,
): Promise<CreditCardRecord> {
  const card = createCreditCard({ id: crypto.randomUUID(), ...input });
  return repo.save(card);
}
