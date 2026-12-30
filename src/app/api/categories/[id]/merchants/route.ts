import type { NextRequest } from "next/server";
import { listCategoryMerchantsUseCase } from "../../../../../application/use-cases/ListCategoryMerchantsUseCase";
import { errorResponse } from "../../../_lib/errorResponse";
import { createRepositories } from "../../../_lib/repositories";

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { category, merchantHistory } = createRepositories();
    const merchants = await listCategoryMerchantsUseCase(params.id, category, merchantHistory);
    return Response.json({ merchants });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, _context: { params: { id: string } }) {
  try {
    const key = new URL(request.url).searchParams.get("key");
    if (!key) return Response.json({ error: "key is required" }, { status: 400 });
    const { merchantHistory } = createRepositories();
    await merchantHistory.forget(key);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
