export const UNKNOWN = "unknown";

/** More than one month. A null year means the latest occurrence that is not in the future. */
export type Period =
  /** The last complete months, the current one left out. */
  | { kind: "last"; months: number }
  | { kind: "between"; from: number; to: number; year: number | null }
  | { kind: "since"; month: number; year: number | null }
  | { kind: "year"; year: number | "current" | "previous" };

export type ExpenseQuery = {
  action: "total" | "unsupported";
  /** Category label, `UNKNOWN` when the asked one does not exist, or null for all. */
  category: string | null;
  /** 1-12 */
  month: number | null;
  year: number | null;
  relativeMonth: "current" | "previous" | null;
  /** Set instead of the three above for a range. */
  period?: Period;
  /** Person name, `UNKNOWN` when the asked one does not exist, or null when none was named. */
  person: string | null;
};

export const UNSUPPORTED_QUERY: ExpenseQuery = {
  action: "unsupported",
  category: null,
  month: null,
  year: null,
  relativeMonth: null,
  person: null,
};
