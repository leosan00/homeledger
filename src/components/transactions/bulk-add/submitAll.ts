import { submitPurchase } from "./submitPurchase";
import { submitRow } from "./submitRow";
import { pendingRows } from "./summary";
import {
  type BulkRow,
  type ClosureDays,
  cardIdOf,
  effectiveBillingMonth,
  validateRow,
} from "./types";

export type RowPatch = {
  status: "loading" | "success" | "error";
  error?: string;
  isDuplicate?: boolean;
};

export type SubmitJob = {
  validationError: string | null;
  send: () => Promise<{ isDuplicate: boolean }>;
  update: (patch: RowPatch) => void;
};

export type Outcome = { succeeded: number; failed: number };

function send(row: BulkRow, closureDays: ClosureDays): Promise<{ isDuplicate: boolean }> {
  const cardId = cardIdOf(row);
  if (!cardId) return submitRow(row);
  const billingMonth = effectiveBillingMonth(row, closureDays[cardId] ?? null);
  return submitPurchase(row.personId, row, cardId, billingMonth);
}

/** One job per pending row: card purchases go to installments, the rest to expenses/incomes. */
export function bulkJobs(
  rows: BulkRow[],
  update: (clientId: string, patch: RowPatch) => void,
  closureDays: ClosureDays = {},
): SubmitJob[] {
  return pendingRows(rows).map((row) => ({
    validationError: validateRow(row, closureDays),
    send: () => send(row, closureDays),
    update: (patch) => update(row.clientId, patch),
  }));
}

async function runJob(job: SubmitJob): Promise<boolean> {
  if (job.validationError) {
    job.update({ status: "error", error: job.validationError });
    return false;
  }
  job.update({ status: "loading" });
  try {
    const { isDuplicate } = await job.send();
    job.update({ status: "success", isDuplicate });
    return true;
  } catch (err) {
    job.update({
      status: "error",
      error: err instanceof Error ? err.message : "Erro desconhecido",
    });
    return false;
  }
}

/** One request per row, in order: a failed row is flagged and the rest still go through. */
export async function runJobs(
  jobs: SubmitJob[],
  onProgress: (progress: { current: number; total: number }) => void,
): Promise<Outcome> {
  const outcome: Outcome = { succeeded: 0, failed: 0 };
  for (let i = 0; i < jobs.length; i++) {
    onProgress({ current: i + 1, total: jobs.length });
    if (await runJob(jobs[i])) outcome.succeeded += 1;
    else outcome.failed += 1;
  }
  return outcome;
}
