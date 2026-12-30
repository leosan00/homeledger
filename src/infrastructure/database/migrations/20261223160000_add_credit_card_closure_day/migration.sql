-- Expand step: closureDay replaces the closure rules, which this release stops using. The old
-- columns stay (and the app keeps writing closureType and fixedClosureDay) so the previous release
-- still works if a deploy rolls back. Drop them in a later migration.

-- AlterTable
ALTER TABLE "CreditCard" ADD COLUMN     "closureDay" INTEGER,
ALTER COLUMN "closureType" SET DEFAULT 'VARIABLE',
ALTER COLUMN "dueDayOfMonth" DROP NOT NULL;

-- Keep the closing days already registered.
UPDATE "CreditCard" SET "closureDay" = "fixedClosureDay";
