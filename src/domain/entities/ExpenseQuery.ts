export const UNKNOWN = "unknown";

export type ExpenseQuery = {
  action: "total" | "unsupported";
  /** Category label, `UNKNOWN` when the asked one does not exist, or null for all. */
  category: string | null;
  /** 1-12 */
  month: number | null;
  year: number | null;
  relativeMonth: "current" | "previous" | null;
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
