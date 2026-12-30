import type { NextRequest } from "next/server";

const mockOverview = jest.fn();

jest.mock("../../../../../src/app/api/_lib/repositories", () => ({
  createRepositories: () => ({}),
}));
jest.mock("../../../../../src/application/use-cases/loyalty/GetLoyaltyOverviewUseCase", () => ({
  getLoyaltyOverviewUseCase: (...args: unknown[]) => mockOverview(...args),
}));

import { resolveUsdBrlRate } from "../../../../../src/app/api/_lib/usdBrlRate";
import { GET } from "../../../../../src/app/api/loyalty/overview/route";

function getRequest(query: string): NextRequest {
  return { url: `http://localhost/api/loyalty/overview${query}` } as unknown as NextRequest;
}

const ORIGINAL_RATE = process.env.USD_BRL_RATE;

beforeEach(() => {
  jest.clearAllMocks();
  mockOverview.mockResolvedValue({ programs: [] });
  delete process.env.USD_BRL_RATE;
});

afterAll(() => {
  if (ORIGINAL_RATE === undefined) delete process.env.USD_BRL_RATE;
  else process.env.USD_BRL_RATE = ORIGINAL_RATE;
});

describe("GET /api/loyalty/overview", () => {
  it("passes the month, person and configured dollar rate to the use case", async () => {
    process.env.USD_BRL_RATE = "6,10";
    const res = await GET(getRequest("?year=2026&month=12&personId=ana"));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ overview: { programs: [] } });
    expect(mockOverview).toHaveBeenCalledWith(
      expect.objectContaining({ year: 2026, month: 12, personId: "ana", usdBrlRate: 6.1 }),
      {},
    );
  });

  it("defaults to the current month for everyone", async () => {
    const now = new Date();
    await GET(getRequest(""));

    expect(mockOverview).toHaveBeenCalledWith(
      expect.objectContaining({
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        personId: undefined,
        usdBrlRate: 5.5,
      }),
      {},
    );
  });

  it("rejects an invalid month", async () => {
    const res = await GET(getRequest("?year=2026&month=13"));
    expect(res.status).toBe(400);
    expect(mockOverview).not.toHaveBeenCalled();
  });
});

describe("resolveUsdBrlRate", () => {
  it("falls back to the default for missing or invalid values", () => {
    expect(resolveUsdBrlRate(undefined)).toBe(5.5);
    expect(resolveUsdBrlRate("abc")).toBe(5.5);
    expect(resolveUsdBrlRate("-1")).toBe(5.5);
    expect(resolveUsdBrlRate("5.80")).toBe(5.8);
  });
});
