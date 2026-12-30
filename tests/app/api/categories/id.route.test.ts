import type { NextRequest } from "next/server";

const mockUpdate = jest.fn();

jest.mock("../../../../src/app/api/_lib/repositories", () => ({
  createRepositories: () => ({ category: {} }),
}));
jest.mock("../../../../src/application/use-cases/UpdateCategoryUseCase", () => ({
  updateCategoryUseCase: (...args: unknown[]) => mockUpdate(...args),
}));

import { PATCH } from "../../../../src/app/api/categories/[id]/route";

const params = { params: { id: "cat-1" } };
const patch = (body: unknown) => ({ json: async () => body }) as unknown as NextRequest;

beforeEach(() => {
  jest.clearAllMocks();
  mockUpdate.mockResolvedValue({ id: "cat-1" });
});

describe("PATCH /api/categories/[id]", () => {
  it("passes the monthly budget through when given", async () => {
    const res = await PATCH(patch({ name: "Moradia", monthlyBudget: 4200 }), params);
    expect(res.status).toBe(200);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ id: "cat-1", name: "Moradia", monthlyBudget: 4200 }),
      {},
    );
  });

  it("leaves the budget out when the body has none, so it is kept", async () => {
    await PATCH(patch({ name: "Moradia" }), params);
    expect(mockUpdate.mock.calls[0][0]).not.toHaveProperty("monthlyBudget");
  });

  it("rejects a budget that is not a number or null", async () => {
    const res = await PATCH(patch({ name: "Moradia", monthlyBudget: "abc" }), params);
    expect(res.status).toBe(400);
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
