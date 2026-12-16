import type { NextRequest } from "next/server";
import { z } from "zod";
import { searchExpensesUseCase } from "../../../../application/use-cases/SearchExpensesUseCase";
import { errorResponse } from "../../_lib/errorResponse";
import { createRepositories } from "../../_lib/repositories";
import { todayInBrazil } from "../../_lib/today";

export const runtime = "nodejs";

const RequestSchema = z.object({ query: z.string().trim().min(1).max(500) });

export async function POST(request: NextRequest) {
  try {
    const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return Response.json(
        { error: "A query of up to 500 characters is required" },
        { status: 400 },
      );
    }

    const answer = await searchExpensesUseCase(
      { query: parsed.data.query, today: todayInBrazil(new Date()) },
      createRepositories(),
    );
    return Response.json(answer);
  } catch (error) {
    return errorResponse(error);
  }
}
