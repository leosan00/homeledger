import { batchResolvePendingTransactionsUseCase } from "../../../src/application/use-cases/BatchResolvePendingTransactionsUseCase";
import { NotFoundError, PendingTransactionResolvedError } from "../../../src/domain/errors";

function makeActions() {
  return {
    confirm: jest.fn().mockResolvedValue({ kind: "expense", recordId: "r", isDuplicate: false }),
    discard: jest.fn().mockResolvedValue(undefined),
  };
}

const confirmItem = (id: string) => ({ id, categoryId: "cat-1", creditCardId: null });

describe("batchResolvePendingTransactionsUseCase", () => {
  it("confirms and discards every item and reports each one", async () => {
    const actions = makeActions();
    actions.confirm.mockResolvedValueOnce({ kind: "credit", recordId: "r", isDuplicate: true });

    const result = await batchResolvePendingTransactionsUseCase(
      { confirm: [confirmItem("a"), confirmItem("b")], discard: ["c"] },
      actions,
    );

    expect(actions.confirm).toHaveBeenCalledTimes(2);
    expect(actions.confirm).toHaveBeenCalledWith(confirmItem("a"));
    expect(actions.discard).toHaveBeenCalledWith("c");
    expect(result).toEqual([
      { id: "a", action: "confirm", status: "ok", isDuplicate: true },
      { id: "b", action: "confirm", status: "ok", isDuplicate: false },
      { id: "c", action: "discard", status: "ok" },
    ]);
  });

  it("keeps going when one item fails", async () => {
    const actions = makeActions();
    actions.confirm
      .mockRejectedValueOnce(new Error("Category not allowed"))
      .mockRejectedValueOnce(new PendingTransactionResolvedError());
    actions.discard.mockRejectedValueOnce(new NotFoundError("Pending transaction not found"));

    const result = await batchResolvePendingTransactionsUseCase(
      { confirm: [confirmItem("a"), confirmItem("b"), confirmItem("c")], discard: ["d"] },
      actions,
    );

    expect(result).toEqual([
      { id: "a", action: "confirm", status: "failed", error: "Category not allowed" },
      { id: "b", action: "confirm", status: "already-resolved" },
      { id: "c", action: "confirm", status: "ok", isDuplicate: false },
      { id: "d", action: "discard", status: "already-resolved" },
    ]);
  });

  it("rejects an id that is both confirmed and discarded", async () => {
    const actions = makeActions();

    await expect(
      batchResolvePendingTransactionsUseCase(
        { confirm: [confirmItem("a")], discard: ["a"] },
        actions,
      ),
    ).rejects.toThrow("both");
    expect(actions.confirm).not.toHaveBeenCalled();
  });

  it("rejects an id listed twice", async () => {
    await expect(
      batchResolvePendingTransactionsUseCase({ confirm: [], discard: ["a", "a"] }, makeActions()),
    ).rejects.toThrow("twice");
  });
});
