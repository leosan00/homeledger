"use client";

import type { ExpenseAnswer } from "@/application/use-cases/AnswerExpenseQuestionUseCase";
import { usePrivacy } from "@/components/layout/PrivacyProvider";
import { Card, CardContent } from "@/components/ui/card";
import { formatDatePtBR } from "@/lib/format-date";
import { maskCurrency } from "@/lib/maskCurrency";

type Total = Extract<ExpenseAnswer, { kind: "total" }>;

const MESSAGES = {
  unsupported: 'Ainda não sei responder isso. Tente: "Quanto gastei em mercado em março?"',
  "unknown-category": "Não encontrei essa categoria.",
  "unknown-person": "Não encontrei essa pessoa.",
};

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });

function TotalAnswer({ answer }: { answer: Total }) {
  const { hidden } = usePrivacy();
  const money = (value: number) => maskCurrency(currency.format(value), hidden);
  const month = monthName.format(new Date(Date.UTC(answer.year, answer.month - 1, 1)));
  const count = answer.entries.length;
  const summary = [
    answer.categoryLabel ?? "Todas as categorias",
    `${month} de ${answer.year}`,
    answer.personName ?? "todas as pessoas",
  ].join(", ");

  return (
    <>
      <p className="font-medium">
        {summary}: {money(answer.total)} ({count} {count === 1 ? "lançamento" : "lançamentos"})
      </p>
      <ul className="mt-3 divide-y text-sm">
        {answer.entries.map((entry, index) => (
          // The list is replaced as a whole, so its positions are stable.
          // biome-ignore lint/suspicious/noArrayIndexKey: entries have no id
          <li key={index} className="flex justify-between gap-3 py-2">
            <span>
              {entry.date && (
                <span className="mr-2 text-muted-foreground">
                  {formatDatePtBR(String(entry.date))}
                </span>
              )}
              {entry.description}
            </span>
            <span className="shrink-0 font-mono">{money(entry.amount)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ChatAnswer({ answer }: { answer: ExpenseAnswer }) {
  return (
    <Card>
      <CardContent className="p-6">
        {answer.kind === "total" ? <TotalAnswer answer={answer} /> : <p>{MESSAGES[answer.kind]}</p>}
      </CardContent>
    </Card>
  );
}
