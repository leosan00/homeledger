import type { NextRequest } from "next/server";

const mockList = jest.fn();
const mockForget = jest.fn();

jest.mock("../../../../src/app/api/_lib/repositories", () => ({
  createRepositories: () => ({ category: {}, merchantHistory: { forget: mockForget } }),
}));
jest.mock("../../../../src/application/use-cases/ListCategoryMerchantsUseCase", () => ({
  listCategoryMerchantsUseCase: (...args: unknown[]) => mockList(...args),
}));

import { DELETE, GET } from "../../../../src/app/api/categories/[id]/merchants/route";

const params = { params: { id: "cat-1" } };
const request = (query = "") =>
  ({ url: `http://localhost/api/categories/cat-1/merchants${query}` }) as unknown as NextRequest;

beforeEach(() => jest.clearAllMocks());

describe("GET /api/categories/[id]/merchants", () => {
  it("returns the merchants remembered for the category", async () => {
    mockList.mockResolvedValue([{ merchantKey: "carrefour", categoryId: "cat-1", usageCount: 2 }]);
    const res = await GET(request(), params);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      merchants: [{ merchantKey: "carrefour", categoryId: "cat-1", usageCount: 2 }],
    });
    expect(mockList).toHaveBeenCalledWith("cat-1", {}, expect.anything());
  });
});

describe("DELETE /api/categories/[id]/merchants", () => {
  it("forgets the merchant named in the key query param", async () => {
    const res = await DELETE(request("?key=padaria%20real"), params);
    expect(res.status).toBe(204);
    expect(mockForget).toHaveBeenCalledWith("padaria real");
  });

  it("rejects a request without a key", async () => {
    const res = await DELETE(request(), params);
    expect(res.status).toBe(400);
    expect(mockForget).not.toHaveBeenCalled();
  });
});
