import type { NextRequest } from "next/server";
import { getLoyaltyOverviewUseCase } from "../../../../application/use-cases/loyalty/GetLoyaltyOverviewUseCase";
import { errorResponse } from "../../_lib/errorResponse";
import { createRepositories } from "../../_lib/repositories";
import { resolveUsdBrlRate } from "../../_lib/usdBrlRate";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const today = new Date();
    const year = parseInt(searchParams.get("year") ?? "", 10) || today.getFullYear();
    const month = parseInt(searchParams.get("month") ?? "", 10) || today.getMonth() + 1;
    if (month < 1 || month > 12)
      return Response.json({ error: "month must be between 1 and 12" }, { status: 400 });

    const overview = await getLoyaltyOverviewUseCase(
      {
        year,
        month,
        today,
        usdBrlRate: resolveUsdBrlRate(process.env.USD_BRL_RATE),
        personId: searchParams.get("personId") || undefined,
      },
      createRepositories(),
    );
    return Response.json({ overview });
  } catch (error) {
    return errorResponse(error);
  }
}
