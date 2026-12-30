import type { NextRequest } from "next/server";

const mockBatch = jest.fn();
const mockConfirm = jest.fn();
const mockDiscard = jest.fn();

jest.mock("../../../../../src/app/api/_lib/repositories", () => ({
  createRepositories: () => ({
    pendingTransaction: { name: "pending" },
    transaction: { name: "transactions" },
    category: { name: "categories" },
    creditCardPurchase: { name: "purchases" },
    creditCard: { name: "cards" },
    categoryMemory: { name: "memory" },
  }),
}));
jest.mock("../../../../../src/application/use-cases/ConfirmPendingTransactionUseCase", () => ({
  confirmPendingTransactionUseCase: (...args: unknown[]) => mockConfirm(...args),
  discardPendingTransactionUseCase: (...args: unknown[]) => mockDiscard(...args),
}));
jest.mock(
  "../../../../../src/application/use-cases/BatchResolvePendingTransactionsUseCase",
  () => ({
    batchResolvePendingTransactionsUseCase: (...args: unknown[]) => mockBatch(...args),
  }),
);

import { POST } from "../../../../../src/app/api/pending-transactions/batch/route";

function request(body: unknown): NextRequest {
  return { json: async () => body } as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockBatch.mockResolvedValue([{ id: "a", action: "discard", status: "ok" }]);
});

describe("POST /api/pending-transactions/batch", () => {
  it("resolves the batch and answers 200 with each result", async () => {
    const res = await POST(
      request({
        confirm: [
          { id: "a", categoryId: "cat-1", creditCardId: null, paymentMethod: "PIX" },
          { id: "b", categoryId: null, creditCardId: "card-1", billingMonth: "2026-12" },
        ],
        discard: ["c"],
      }),
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      results: [{ id: "a", action: "discard", status: "ok" }],
    });
    const [input] = mockBatch.mock.calls[0];
    expect(input.discard).toEqual(["c"]);
    expect(input.confirm[0]).toMatchObject({ id: "a", paymentMethod: "PIX" });
    expect(input.confirm[1]).toMatchObject({
      id: "b",
      creditCardId: "card-1",
      billingMonth: { year: 2026, month: 12 },
    });
  });

  it("wires confirm and discard to the single-item use cases", async () => {
    mockConfirm.mockResolvedValue({ kind: "expense", recordId: "r", isDuplicate: false });
    await POST(request({ confirm: [], discard: [] }));
    const [, actions] = mockBatch.mock.calls[0];

    await actions.confirm({ id: "a", categoryId: null, creditCardId: null });
    await actions.discard("b");

    const [confirmInput, deps] = mockConfirm.mock.calls[0];
    expect(confirmInput).toMatchObject({ id: "a", categoryId: null, creditCardId: null });
    expect(confirmInput.recordId).toEqual(expect.any(String));
    expect(Object.keys(deps).sort()).toEqual([
      "categories",
      "categoryMemory",
      "creditCards",
      "pending",
      "purchases",
      "transactions",
    ]);
    expect(mockDiscard).toHaveBeenCalledWith("b", { name: "pending" });
  });

  it.each([
    ["missing lists", {}],
    ["bad item", { confirm: [{ id: "a" }], discard: [] }],
    [
      "bad billing month",
      {
        confirm: [{ id: "a", categoryId: null, creditCardId: "c", billingMonth: "dez" }],
        discard: [],
      },
    ],
    ["too many items", { confirm: [], discard: Array.from({ length: 201 }, (_, i) => `p${i}`) }],
  ])("answers 400 for %s", async (_label, body) => {
    const res = await POST(request(body));
    expect(res.status).toBe(400);
    expect(mockBatch).not.toHaveBeenCalled();
  });

  it("answers 400 when the use case rejects the batch", async () => {
    mockBatch.mockRejectedValue(new Error("A pending transaction was listed twice"));
    const res = await POST(request({ confirm: [], discard: ["a", "a"] }));
    expect(res.status).toBe(400);
  });
});
