"use client";

import { type FormEvent, useState } from "react";
import type { ExpenseAnswer } from "@/application/use-cases/AnswerExpenseQuestionUseCase";
import type { SearchAnswer } from "@/application/use-cases/SearchExpensesUseCase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatAnswer } from "./ChatAnswer";
import { SearchResults } from "./SearchResults";

const MODES = {
  total: {
    label: "Total por categoria",
    url: "/api/chat",
    field: "question",
    placeholder: "Quanto gastei em mercado em março?",
    action: "Perguntar",
    waiting: "Pensando… pode levar alguns segundos",
    failed: "O assistente está indisponível no momento.",
  },
  search: {
    label: "Buscar pela descrição",
    url: "/api/chat/search",
    field: "query",
    placeholder: "Passagem do cruzeiro",
    action: "Buscar",
    waiting: "Buscando…",
    failed: "Não foi possível buscar agora.",
  },
};
type Mode = keyof typeof MODES;

type State =
  | { status: "idle" | "waiting" | "failed" }
  | { status: "answered"; mode: "total"; answer: ExpenseAnswer }
  | { status: "answered"; mode: "search"; answer: SearchAnswer; query: string }
  | { status: "picking" };

async function fetchAnswer(mode: Mode, question: string, pick?: boolean): Promise<State> {
  try {
    const response = await fetch(MODES[mode].url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [MODES[mode].field]: question, pick }),
    });
    if (!response.ok) return { status: "failed" };
    const answer = await response.json();
    return { status: "answered", mode, answer, query: question } as State;
  } catch {
    return { status: "failed" };
  }
}

type ResultProps = { state: State; mode: Mode; onPick: (query: string) => void };

function Result({ state, mode, onPick }: ResultProps) {
  if (state.status === "picking") {
    return (
      <p className="text-sm text-muted-foreground">
        O assistente está lendo as linhas… pode levar alguns segundos
      </p>
    );
  }
  if (state.status === "waiting") {
    return <p className="text-sm text-muted-foreground">{MODES[mode].waiting}</p>;
  }
  if (state.status === "failed") return <p>{MODES[mode].failed}</p>;
  if (state.status !== "answered") return null;

  if (state.mode === "total") return <ChatAnswer answer={state.answer} />;

  const { answer, query } = state;
  const canPick = !answer.assistant && !answer.unclearPeriod && answer.words.length > 0;
  return (
    <div className="flex flex-col gap-3">
      {canPick && (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => onPick(query)}
        >
          Marcar com o assistente
        </Button>
      )}
      <SearchResults answer={answer} />
    </div>
  );
}

export function ChatPanel() {
  const [mode, setMode] = useState<Mode>("total");
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const waiting = state.status === "waiting" || state.status === "picking";

  function choose(next: Mode) {
    setMode(next);
    setState({ status: "idle" });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (waiting || !question.trim()) return;
    setState({ status: "waiting" });
    setState(await fetchAnswer(mode, question));
  }

  async function pick(query: string) {
    setState({ status: "picking" });
    setState(await fetchAnswer("search", query, true));
  }

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-wrap gap-4 text-sm" disabled={waiting}>
        <legend className="sr-only">Tipo de pergunta</legend>
        {(Object.keys(MODES) as Mode[]).map((key) => (
          <label key={key} className="flex cursor-pointer items-center gap-2 py-1">
            <input
              type="radio"
              name="mode"
              className="accent-primary"
              checked={mode === key}
              onChange={() => choose(key)}
            />
            {MODES[key].label}
          </label>
        ))}
      </fieldset>
      <form onSubmit={submit} className="flex gap-2">
        <Input
          aria-label="Sua pergunta"
          placeholder={MODES[mode].placeholder}
          maxLength={500}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <Button type="submit" disabled={waiting}>
          {MODES[mode].action}
        </Button>
      </form>
      <div aria-live="polite">
        <Result state={state} mode={mode} onPick={pick} />
      </div>
    </div>
  );
}
