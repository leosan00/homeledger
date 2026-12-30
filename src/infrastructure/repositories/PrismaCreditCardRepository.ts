import type { Prisma, PrismaClient } from "@prisma/client";
import type { CreditCardRecord } from "../../domain/entities/CreditCard";

/**
 * Columns the previous release still reads. Written alongside closureDay so a rollback finds
 * coherent cards; drop together with the columns in a later migration.
 */
export function legacyClosureColumns(closureDay: number | null) {
  return {
    closureType: closureDay == null ? ("VARIABLE" as const) : ("FIXED" as const),
    fixedClosureDay: closureDay,
  };
}

import type { ICreditCardRepository } from "../../domain/repositories/ICreditCardRepository";

function toRecord(row: {
  id: string;
  name: string;
  closureDay: number | null;
  dueDayOfMonth: number | null;
  color: string;
  loyaltyProgramId: string | null;
  pointsPerDollar: Prisma.Decimal | null;
  createdAt: Date;
}): CreditCardRecord {
  return {
    id: row.id,
    name: row.name,
    closureDay: row.closureDay,
    dueDayOfMonth: row.dueDayOfMonth,
    color: row.color,
    loyaltyProgramId: row.loyaltyProgramId,
    pointsPerDollar: row.pointsPerDollar === null ? null : Number(row.pointsPerDollar),
    createdAt: row.createdAt,
  };
}

export class PrismaCreditCardRepository implements ICreditCardRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(card: Omit<CreditCardRecord, "createdAt">): Promise<CreditCardRecord> {
    const row = await this.prisma.creditCard.create({
      data: {
        id: card.id,
        name: card.name,
        closureDay: card.closureDay,
        dueDayOfMonth: card.dueDayOfMonth,
        ...legacyClosureColumns(card.closureDay),
        color: card.color,
        loyaltyProgramId: card.loyaltyProgramId,
        pointsPerDollar: card.pointsPerDollar,
      },
    });
    return toRecord(row);
  }

  async update(card: Omit<CreditCardRecord, "createdAt">): Promise<CreditCardRecord> {
    const row = await this.prisma.creditCard.update({
      where: { id: card.id },
      data: {
        name: card.name,
        closureDay: card.closureDay,
        dueDayOfMonth: card.dueDayOfMonth,
        ...legacyClosureColumns(card.closureDay),
        color: card.color,
        loyaltyProgramId: card.loyaltyProgramId,
        pointsPerDollar: card.pointsPerDollar,
      },
    });
    return toRecord(row);
  }

  async findById(id: string): Promise<CreditCardRecord | null> {
    const row = await this.prisma.creditCard.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async findAll(): Promise<CreditCardRecord[]> {
    const rows = await this.prisma.creditCard.findMany({ orderBy: { name: "asc" } });
    return rows.map(toRecord);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.creditCard.delete({ where: { id } });
  }

  async hasPurchases(id: string): Promise<boolean> {
    const count = await this.prisma.creditCardPurchase.count({
      where: { creditCardId: { equals: id } },
    });
    return count > 0;
  }
}
