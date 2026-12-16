"use client";

import { type FormEvent, useState } from "react";
import type { ExpenseAnswer } from "@/application/use-cases/AnswerExpenseQuestionUseCase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatAnswer } from "./ChatAnswer";

type State =
  | { status: "idle" | "waiting" | "failed" }
  | { status: "answered"; answer: ExpenseAnswer };

async function fetchAnswer(question: string): Promise<State> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    if (!response.ok) return { status: "failed" };
    return { status: "answered", answer: await response.json() };
  } catch {
    return { status: "failed" };
  }
}

export function ChatPanel() {
  const [question, setQuestion] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const waiting = state.status === "waiting";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (waiting || !question.trim()) return;
    setState({ status: "waiting" });
    setState(await fetchAnswer(question));
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex gap-2">
        <Input
          aria-label="Sua pergunta"
          placeholder="Quanto gastei em mercado em março?"
          maxLength={500}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <Button type="submit" disabled={waiting}>
          Perguntar
        </Button>
      </form>
      <div aria-live="polite">
        {waiting && (
          <p className="text-sm text-muted-foreground">Pensando… pode levar alguns segundos</p>
        )}
        {state.status === "failed" && <p>O assistente está indisponível no momento.</p>}
        {state.status === "answered" && <ChatAnswer answer={state.answer} />}
      </div>
    </div>
  );
}
