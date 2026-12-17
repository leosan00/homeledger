"use client";

import { useState } from "react";
import type { SearchAnswer, SearchResultRow } from "@/application/use-cases/SearchExpensesUseCase";
import { usePrivacy } from "@/components/layout/PrivacyProvider";
import { Card, CardContent } from "@/components/ui/card";
import { formatDatePtBR } from "@/lib/format-date";
import { maskCurrency } from "@/lib/maskCurrency";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });

type Money = (value: number) => string;

function period({ month, year }: SearchAnswer): string {
  if (year === null) return "todos os meses";
  if (month === null) return String(year);
  return `${monthName.format(new Date(Date.UTC(year, month - 1, 1)))} de ${year}`;
}

// Dates arrive as strings through JSON.
const day = (date: Date) => formatDatePtBR(String(date));
const month = (date: Date) => day(date).slice(3);

function details(row: SearchResultRow, when: string): string {
  return [when, row.personName, row.categoryLabel, row.installments > 1 && `${row.installments}x`]
    .filter(Boolean)
    .join(" · ");
}

function Line({ row, when, value }: { row: SearchResultRow; when: string; value: string }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="block break-words">{row.description}</span>
        <span className="block text-muted-foreground">{details(row, when)}</span>
      </span>
      <span className="shrink-0 font-mono">{value}</span>
    </>
  );
}

const ASSISTANT = {
  picked: "Marcadas pelo assistente. Confira antes de usar o total.",
  nothing: "O assistente não marcou nenhuma linha; as marcações não mudaram.",
  unavailable: "O assistente está indisponível agora; as marcações não mudaram.",
};

function hint(rows: SearchResultRow[], related: SearchResultRow[]): string | null {
  if (rows.length === 0 && related.length > 0) {
    return "Nenhuma descrição tem essas palavras. Veja se alguma destas é o que você procura.";
  }
  return rows.some((row) => row.matchesAll)
    ? null
    : "Nenhuma linha tem tudo o que você buscou. Marque as que valem.";
}

type MatchesProps = {
  rows: SearchResultRow[];
  related: SearchResultRow[];
  money: Money;
  picked: boolean;
};

/** Word matches, then rows related by meaning, all counted by the same ticks. */
function Matches({ rows: matched, related, money, picked }: MatchesProps) {
  const rows = [...matched, ...related];
  // The assistant's own note replaces the advice about the words.
  const note = picked ? null : hint(matched, related);
  const [ticked, setTicked] = useState(() => rows.map((row) => row.matchesAll));
  const cents = rows.reduce((sum, r, i) => sum + (ticked[i] ? Math.round(r.amount * 100) : 0), 0);
  const toggle = (index: number) =>
    setTicked((current) => current.map((value, i) => (i === index ? !value : value)));

  return (
    <>
      <p className="font-medium">Total marcado: {money(cents / 100)}</p>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
      <ul className="mt-3 divide-y text-sm">
        {rows.map((row, index) => (
          // The list is replaced as a whole, so its positions are stable.
          // biome-ignore lint/suspicious/noArrayIndexKey: rows have no id
          <li key={index}>
            {related.length > 0 && index === matched.length && (
              <p className="pt-3 font-medium">Talvez relacionadas (pelo significado)</p>
            )}
            <label className="flex cursor-pointer items-start gap-3 py-2">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-primary"
                checked={ticked[index]}
                onChange={() => toggle(index)}
              />
              <Line row={row} when={day(row.date)} value={money(row.amount)} />
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}

function Recurring({ rows, money }: { rows: SearchResultRow[]; money: Money }) {
  return (
    <div className="mt-4">
      <p className="font-medium">Recorrentes (fora da soma)</p>
      <ul className="mt-2 divide-y text-sm">
        {rows.map((row, index) => {
          const until = row.endDate ? ` até ${month(row.endDate)}` : "";
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: rows have no id
            <li key={index} className="flex items-start gap-3 py-2">
              <Line
                row={row}
                when={`desde ${month(row.date)}${until}`}
                value={`${money(row.amount)} por mês`}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Content({ answer }: { answer: SearchAnswer }) {
  const { hidden } = usePrivacy();
  const money = (value: number) => maskCurrency(currency.format(value), hidden);

  if (answer.unclearPeriod) return <p>Busque um mês ou um ano por vez.</p>;
  if (answer.words.length === 0) return <p>Escreva o que você comprou.</p>;
  const listed = answer.rows.length + answer.related.length;
  const empty = listed === 0 && answer.recurring.length === 0;

  return (
    <>
      <p className="text-sm text-muted-foreground">
        {answer.personName ?? "Todas as pessoas"}, {period(answer)}
      </p>
      {empty && <p>Nenhuma despesa encontrada.</p>}
      {answer.relatedUnavailable && <p>A busca por significado está indisponível agora.</p>}
      {answer.assistant && <p className="text-sm">{ASSISTANT[answer.assistant]}</p>}
      {listed > 0 && (
        <Matches
          rows={answer.rows}
          related={answer.related}
          money={money}
          picked={answer.assistant === "picked"}
        />
      )}
      {answer.recurring.length > 0 && <Recurring rows={answer.recurring} money={money} />}
    </>
  );
}

export function SearchResults({ answer }: { answer: SearchAnswer }) {
  return (
    <Card>
      <CardContent className="p-6">
        <Content answer={answer} />
      </CardContent>
    </Card>
  );
}
