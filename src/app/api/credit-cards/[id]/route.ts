import type { NextRequest } from "next/server";
import { deleteCreditCardUseCase } from "../../../../application/use-cases/DeleteCreditCardUseCase";
import { updateCreditCardUseCase } from "../../../../application/use-cases/UpdateCreditCardUseCase";
import { errorResponse } from "../../_lib/errorResponse";
import { createRepositories } from "../../_lib/repositories";

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json();
    const { creditCard } = createRepositories();
    const card = await updateCreditCardUseCase(
      {
        id: params.id,
        name: body.name,
        closureDay: body.closureDay ?? null,
        dueDayOfMonth: body.dueDayOfMonth ?? null,
        color: body.color,
        loyaltyProgramId: body.loyaltyProgramId,
        pointsPerDollar: body.pointsPerDollar,
      },
      creditCard,
    );
    return Response.json(card);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { creditCard } = createRepositories();
    await deleteCreditCardUseCase(params.id, creditCard);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
