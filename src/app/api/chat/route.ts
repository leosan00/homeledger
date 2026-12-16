import type { NextRequest } from "next/server";
import { z } from "zod";
import { answerExpenseQuestionUseCase } from "../../../application/use-cases/AnswerExpenseQuestionUseCase";
import { OllamaQuestionInterpreter } from "../../../infrastructure/llm/OllamaQuestionInterpreter";
import { errorResponse } from "../_lib/errorResponse";
import { createRepositories } from "../_lib/repositories";
import { todayInBrazil } from "../_lib/today";

export const runtime = "nodejs";

const RequestSchema = z.object({ question: z.string().trim().min(1).max(500) });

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
