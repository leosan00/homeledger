"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet } from "@/components/ui/sheet";
import { InvestmentForm } from "./InvestmentForm";
import type { Category, CreditCard, Person } from "./types";
import { UnifiedTransactionForm } from "./UnifiedTransactionForm";
import type { FormType } from "./unifiedTransactionForm/billing";

type Tab = FormType | "investment";

const TABS: { value: Tab; label: string }[] = [
  { value: "expense", label: "Despesa" },
  { value: "income", label: "Receita" },
  { value: "credit", label: "Cartão" },
  { value: "investment", label: "Investimento" },
];

type Props = {
  open: boolean;
  onClose: () => void;
  people: Person[];
  categories: Category[];
  creditCards: CreditCard[];
  defaultPersonId?: string;
};

/** "Nova transação": one sheet for every kind of entry, investments included. */
export function NewTransactionSheet({
  open,
  onClose,
  people,
  categories,
  creditCards,
  defaultPersonId = "",
}: Props) {
  const [tab, setTab] = useState<Tab>("expense");

  return (
    <Sheet open={open} onClose={onClose} title="Nova transação">
      <div className="flex flex-1 flex-col gap-5">
        <SegmentedControl label="Tipo" options={TABS} value={tab} onChange={setTab} />
        {tab === "investment" ? (
          <InvestmentForm
            people={people}
            categories={categories}
            defaultPersonId={defaultPersonId}
            onSuccess={onClose}
            onCancel={onClose}
          />
        ) : (
          <UnifiedTransactionForm
            type={tab}
            people={people}
            categories={categories}
            creditCards={creditCards}
            defaultPersonId={defaultPersonId}
            onSuccess={({ addAnother }) => {
              if (!addAnother) onClose();
            }}
            onCancel={onClose}
            allowAddAnother
          />
        )}
      </div>
    </Sheet>
  );
}
