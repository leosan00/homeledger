import type { NextRequest } from "next/server";
import { z } from "zod";
import { searchExpensesUseCase } from "../../../../application/use-cases/SearchExpensesUseCase";
import { OllamaDescriptionPicker } from "../../../../infrastructure/llm/OllamaDescriptionPicker";
import { CachedEmbedder, OllamaEmbedder } from "../../../../infrastructure/llm/OllamaEmbedder";
import { errorResponse } from "../../_lib/errorResponse";
import { createRepositories } from "../../_lib/repositories";
import { todayInBrazil } from "../../_lib/today";

export const runtime = "nodejs";

// One per server process, so descriptions are embedded only once until it restarts.
const embedder = new CachedEmbedder(
  new OllamaEmbedder(
    process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
    process.env.OLLAMA_EMBED_MODEL ?? "bge-m3",
  ),
);

const RequestSchema = z.object({
  query: z.string().trim().min(1).max(500),
  pick: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: "A query of up to 500 characters is required" },
        { status: 400 },
      );
    }

    const picker = new OllamaDescriptionPicker(
      process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
      process.env.OLLAMA_PICK_MODEL ?? "qwen2.5:3b",
    );
    const answer = await searchExpensesUseCase(
      { ...parsed.data, today: todayInBrazil(new Date()) },
      { ...createRepositories(), embedder, picker },
    );
    return Response.json(answer);
  } catch (error) {
    return errorResponse(error);
  }
}
