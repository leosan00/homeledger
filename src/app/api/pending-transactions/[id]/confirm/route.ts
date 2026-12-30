import type { NextRequest } from "next/server";
import { confirmPendingTransactionUseCase } from "../../../../../application/use-cases/ConfirmPendingTransactionUseCase";
import { errorResponse } from "../../../_lib/errorResponse";
import { createRepositories } from "../../../_lib/repositories";
import { ConfirmBodySchema, confirmDeps, toConfirmFields } from "../../_lib/confirmBody";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const parsed = ConfirmBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid request body", details: parsed.error.issues },
        { status: 400 },
      );
    }

    const fields = toConfirmFields(parsed.data);
    if (!fields.value) return Response.json({ error: fields.error }, { status: 400 });

    const result = await confirmPendingTransactionUseCase(
      { id: params.id, recordId: crypto.randomUUID(), ...fields.value },
      confirmDeps(createRepositories()),
    );
    return Response.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
