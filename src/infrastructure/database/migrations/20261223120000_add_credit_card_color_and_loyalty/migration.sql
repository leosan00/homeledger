-- AlterTable
ALTER TABLE "CreditCard" ADD COLUMN     "color" TEXT NOT NULL DEFAULT '#0b6544',
ADD COLUMN     "loyaltyProgramId" TEXT,
ADD COLUMN     "pointsPerDollar" DECIMAL(6,2);

-- AddForeignKey
ALTER TABLE "CreditCard" ADD CONSTRAINT "CreditCard_loyaltyProgramId_fkey" FOREIGN KEY ("loyaltyProgramId") REFERENCES "LoyaltyProgram"("id") ON DELETE SET NULL ON UPDATE CASCADE;
