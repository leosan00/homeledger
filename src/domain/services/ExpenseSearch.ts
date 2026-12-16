import { unexplainedWords } from "./QuestionCoverage";
import { normalizeText, removeWords, wordsIn } from "./QuestionText";

export type Search = {
  words: string[];
  person: string | null;
  month: number | null;
  year: number | null;
};

export type SearchRecord = {
  kind: "expense" | "purchase" | "refund" | "recurring";
  description: string;
  /** For a recurring rule, when it starts. */
  date: Date;
  endDate?: Date | null;
  categoryId: string | null;
  /** One, or one per person of a split purchase. */
  shares: { personId: string; amount: number }[];
  /** The full value of a purchase, shown when no person is named. */
  totalAmount?: number;
  installments?: number;
};

export type SearchRow = {
  description: string;
  date: Date;
  endDate: Date | null;
  categoryId: string | null;
  personIds: string[];
  amount: number;
  installments: number;
  matchesAll: boolean;
};

type Month = { year: number; month: number };

const MONTHS = [
  "janeiro",
  "fevereiro",
  "marco",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

function singular(word: string): string {
  if (word.endsWith("ns")) return `${word.slice(0, -2)}m`;
  if (word.endsWith("oes")) return `${word.slice(0, -3)}ao`;
  return word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word;
}

function tokens(text: string): string[] {
  return (normalizeText(text).match(/[a-z0-9]+/g) ?? []).map(singular);
}

/** A month without a year is its latest occurrence that is not in the future. */
function readPeriod(text: string, today: Month): Pick<Search, "month" | "year"> {
  if (/\b(mes passado|ultimo mes|mes anterior)\b/.test(text)) {
    return today.month === 1
      ? { month: 12, year: today.year - 1 }
      : { month: today.month - 1, year: today.year };
  }
  if (/\b((n?es[st]e|d?es[st]e) mes|mes atual)\b/.test(text)) {
    return { month: today.month, year: today.year };
  }
  const numeric = /\b(0?[1-9]|1[0-2])\/(20\d{2})\b/.exec(text);
  if (numeric) return { month: Number(numeric[1]), year: Number(numeric[2]) };

  const named = MONTHS.findIndex((name) => new RegExp(`\\b${name}\\b`).test(text));
  const written = /\b20\d{2}\b/.exec(text);
  const year = written ? Number(written[0]) : null;
  if (named < 0) return { month: null, year };

  const month = named + 1;
  return { month, year: year ?? (month > today.month ? today.year - 1 : today.year) };
}

export function readSearch(query: string, people: string[], today: Month): Search {
  const text = normalizeText(query);
  const named = wordsIn(text, people);

  return {
    words: Array.from(new Set(unexplainedWords(query, people).map(singular))),
    person: named.length === 1 ? named[0] : null,
    // Names go first, so that a person called Marco is not the month of March.
    ...readPeriod(removeWords(text, people), today),
  };
}

const monthIndex = (date: Date) => date.getUTCFullYear() * 12 + date.getUTCMonth();

/** Whether the record's date, or a recurring rule's active period, overlaps the period asked. */
function inPeriod(record: SearchRecord, { month, year }: Search): boolean {
  if (year === null) return true;
  const first = year * 12 + (month ? month - 1 : 0);
  const last = year * 12 + (month ? month - 1 : 11);
  const start = monthIndex(record.date);
  if (record.kind !== "recurring") return start >= first && start <= last;

  return start <= last && (!record.endDate || monthIndex(record.endDate) >= first);
}

function toRow(record: SearchRecord, search: Search, personId: string | null): SearchRow | null {
  const found = new Set(tokens(record.description));
  const matched = search.words.filter((word) => found.has(word)).length;
  if (matched === 0 || !inPeriod(record, search)) return null;

  const shares = record.shares.filter((s) => !personId || s.personId === personId);
  if (shares.length === 0) return null;

  const shared = shares.reduce((sum, s) => sum + Math.round(s.amount * 100), 0) / 100;
  const value = personId ? shared : (record.totalAmount ?? shared);

  return {
    description: record.description,
    date: record.date,
    endDate: record.endDate ?? null,
    categoryId: record.categoryId,
    personIds: shares.map((s) => s.personId),
    amount: record.kind === "refund" ? -value : value,
    installments: record.installments ?? 1,
    matchesAll: matched === search.words.length,
  };
}

export function searchExpenses(
  records: SearchRecord[],
  search: Search,
  personId: string | null,
): { rows: SearchRow[]; recurring: SearchRow[] } {
  const find = (recurring: boolean) =>
    records
      .filter((r) => (r.kind === "recurring") === recurring)
      .flatMap((r) => toRow(r, search, personId) ?? [])
      .sort(
        (a, b) =>
          Number(b.matchesAll) - Number(a.matchesAll) || b.date.getTime() - a.date.getTime(),
      );

  return { rows: find(false), recurring: find(true) };
}
