import type { ExpenseQuery } from "../../src/domain/entities/ExpenseQuery";

export type CaseResult = {
  question: string;
  expected: ExpenseQuery;
  /** null when the interpreter failed. */
  actual: ExpenseQuery | null;
  ms: number;
};

const FIELDS = ["action", "category", "month", "year", "relativeMonth", "person"] as const;
const MIN_ACCURACY = 0.85;
const MAX_MEDIAN_MS = 30_000;

function isCorrect({ expected, actual }: CaseResult): boolean {
  return actual !== null && FIELDS.every((field) => actual[field] === expected[field]);
}

function median(sorted: number[]): number {
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function summarize(results: CaseResult[]) {
  const failures = results.filter((r) => !isCorrect(r));
  const times = results.map((r) => r.ms).sort((a, b) => a - b);
  const correct = results.length - failures.length;
  const medianMs = median(times);

  return {
    correct,
    total: results.length,
    medianMs,
    maxMs: times[times.length - 1],
    passed: correct / results.length >= MIN_ACCURACY && medianMs <= MAX_MEDIAN_MS,
    failures,
  };
}
