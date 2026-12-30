"use client";

import type { Category, Person } from "../types";
import { BulkDefaults } from "./BulkDefaults";
import { BulkFooter } from "./BulkFooter";
import { BulkTable } from "./BulkTable";
import { summarize } from "./summary";
import { useBulkRows } from "./useBulkRows";
import { useBulkSubmit } from "./useBulkSubmit";

export type BulkCreditCard = { id: string; name: string; closureDay: number | null };

type Props = {
  people: Person[];
  categories: Category[];
  creditCards: BulkCreditCard[];
  defaultPersonId?: string;
};

/** Everything entered in a sitting, one row each: expenses, incomes and card purchases. */
export function BulkAddClient({ people, categories, creditCards, defaultPersonId = "" }: Props) {
  const today = new Date().toISOString().split("T")[0];
  const bulk = useBulkRows({ personId: defaultPersonId, date: today, payment: "PIX" });
  const { submitting, progress, submitAll } = useBulkSubmit(bulk, creditCards);

  return (
    <div className="flex flex-col gap-5">
      <BulkDefaults
        defaults={bulk.defaults}
        onChange={bulk.setDefaults}
        people={people}
        cards={creditCards}
        disabled={submitting}
      />
      <BulkTable
        bulk={bulk}
        people={people}
        categories={categories}
        cards={creditCards}
        disabled={submitting}
      />
      <BulkFooter
        totals={summarize(bulk.rows)}
        progress={progress}
        submitting={submitting}
        onSubmit={submitAll}
      />
    </div>
  );
}
