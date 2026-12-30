import {
  bulkJobs,
  type RowPatch,
  runJobs,
  type SubmitJob,
} from "@/components/transactions/bulk-add/submitAll";
import { submitPurchase } from "@/components/transactions/bulk-add/submitPurchase";
import { submitRow } from "@/components/transactions/bulk-add/submitRow";
import { type BulkRow, createEmptyRow } from "@/components/transactions/bulk-add/types";

jest.mock("@/components/transactions/bulk-add/submitPurchase", () => ({
  submitPurchase: jest.fn(),
}));
jest.mock("@/components/transactions/bulk-add/submitRow", () => ({ submitRow: jest.fn() }));

const mockedSubmitPurchase = jest.mocked(submitPurchase);
const mockedSubmitRow = jest.mocked(submitRow);

function row(patch: Partial<BulkRow> = {}): BulkRow {
  return {
    ...createEmptyRow({ personId: "person-1", date: "2026-08-17", payment: "PIX" }),
    amount: "10,00",
    ...patch,
  };
}

beforeEach(() => {
  mockedSubmitPurchase.mockReset().mockResolvedValue({ isDuplicate: false });
  mockedSubmitRow.mockReset().mockResolvedValue({ isDuplicate: false });
});

describe("bulkJobs", () => {
  it("skips untouched and already saved rows", () => {
    const rows = [row({ amount: "" }), row({ status: "success" }), row()];

    expect(bulkJobs(rows, jest.fn())).toHaveLength(1);
  });

  it("flags an invalid row and routes updates to its client id", () => {
    const update = jest.fn();
    const invalid = row({ personId: "" });
    const [job] = bulkJobs([invalid], update);

    expect(job.validationError).toBe("Selecione a pessoa.");
    job.update({ status: "error" });
    expect(update).toHaveBeenCalledWith(invalid.clientId, { status: "error" });
  });

  it("sends the bill suggested by the card's closing day when none was picked", async () => {
    const [job] = bulkJobs([row({ payment: "card:card-1", date: "2026-08-17" })], jest.fn(), {
      "card-1": 10,
    });

    expect(job.validationError).toBeNull();
    await job.send();
    expect(mockedSubmitPurchase).toHaveBeenCalledWith(
      "person-1",
      expect.anything(),
      "card-1",
      "2026-09",
    );
  });

  it("requires a bill for a card row without a closing day", () => {
    const [withoutBill, withBill] = bulkJobs(
      [row({ payment: "card:card-1" }), row({ payment: "card:card-1", billingMonth: "2026-09" })],
      jest.fn(),
    );

    expect(withoutBill.validationError).toBe("Informe a fatura (mês).");
    expect(withBill.validationError).toBeNull();
  });

  it("sends card rows as purchases and the rest as expenses or incomes", async () => {
    const purchase = row({ payment: "card:card-2", billingMonth: "2026-11", personId: "person-2" });
    const expense = row({ payment: "PIX" });
    const income = row({ type: "income", payment: "card:card-1" });

    for (const job of bulkJobs([purchase, expense, income], jest.fn())) {
      await job.send();
    }

    expect(mockedSubmitPurchase).toHaveBeenCalledTimes(1);
    expect(mockedSubmitPurchase).toHaveBeenCalledWith("person-2", purchase, "card-2", "2026-11");
    expect(mockedSubmitRow.mock.calls.map((c) => c[0])).toEqual([expense, income]);
  });
});

describe("runJobs", () => {
  function job(send: SubmitJob["send"], validationError: string | null = null) {
    const patches: RowPatch[] = [];
    return { validationError, send, update: (p: RowPatch) => patches.push(p), patches };
  }

  it("marks outcomes, continues after a failure and reports progress", async () => {
    const ok = job(async () => ({ isDuplicate: true }));
    const bad = job(async () => {
      throw new Error("Fechamento não configurado.");
    });
    const invalid = job(async () => ({ isDuplicate: false }), "Informe a data.");
    const progress = jest.fn();

    const outcome = await runJobs([bad, invalid, ok], progress);

    expect(outcome).toEqual({ succeeded: 1, failed: 2 });
    expect(bad.patches).toEqual([
      { status: "loading" },
      { status: "error", error: "Fechamento não configurado." },
    ]);
    expect(invalid.patches).toEqual([{ status: "error", error: "Informe a data." }]);
    expect(ok.patches).toEqual([{ status: "loading" }, { status: "success", isDuplicate: true }]);
    expect(progress.mock.calls.map((c) => c[0])).toEqual([
      { current: 1, total: 3 },
      { current: 2, total: 3 },
      { current: 3, total: 3 },
    ]);
  });

  it("falls back to a generic message for a non-Error rejection", async () => {
    const odd = job(() => Promise.reject("boom"));

    await runJobs([odd], jest.fn());

    expect(odd.patches[1]).toEqual({ status: "error", error: "Erro desconhecido" });
  });
});
