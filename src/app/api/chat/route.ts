import type { NextRequest } from "next/server";
import { z } from "zod";
import { answerExpenseQuestionUseCase } from "../../../application/use-cases/AnswerExpenseQuestionUseCase";
import { OllamaQuestionInterpreter } from "../../../infrastructure/llm/OllamaQuestionInterpreter";
import { errorResponse } from "../_lib/errorResponse";
import { createRepositories } from "../_lib/repositories";

export const runtime = "nodejs";

const RequestSchema = z.object({ question: z.string().trim().min(1).max(500) });

/** The household's month, which on a UTC server differs on the last evening of a month. */
function todayInBrazil(now: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { year: value("year"), month: value("month") };
}

export async function POST(request: NextRequest) {
  try {
    const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: "A question of up to 500 characters is required" },
        { status: 400 },
      );
    }

    const interpreter = new OllamaQuestionInterpreter(
      process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
      process.env.OLLAMA_MODEL ?? "llama3.2:3b",
    );
    const answer = await answerExpenseQuestionUseCase(
      {
        question: parsed.data.question,
        selectedPersonId: request.cookies.get("global-person-id")?.value,
        today: todayInBrazil(new Date()),
      },
      { interpreter, ...createRepositories() },
    );
    return Response.json(answer);
  } catch (error) {
    return errorResponse(error);
  }
}
