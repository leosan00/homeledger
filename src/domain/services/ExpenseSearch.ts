import { unexplainedWords } from "./QuestionCoverage";
import { normalizeText, removeWords, wordsIn } from "./QuestionText";

export type Search = {
  words: string[];
  person: string | null;
  month: number | null;
  year: number | null;
  /** A range or several periods, which the search does not do. */
  unclearPeriod: boolean;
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

/** Asking words the totals chat does not ignore. It must not: it totals only what it understands. */
const ASKING = (
  "eu nos gente pra pro pras pros pelo pela sobre custa custou custaram comprei comprou compramos " +
  "comprado ficou deu gastaram gastaria gastando pagamos pagaram quero queria ver saber esse essa " +
  "este esta nesse neste"
).split(" ");

/** Endings that change in the plural. Both sides go through this, so it need not be a real word. */
const PLURALS: [RegExp, string][] = [
  [/ns$/, "m"],
  [/^maes$/, "mae"],
  [/(oes|aes)$/, "ao"],
  [/(?<=..)([aeou])is$/, "$1l"],
  [/(?<=..)s$/, ""],
  // "flores" and "luzes" leave an "e" behind; "árvore" loses its own, so that both still meet.
  [/(?<=.[rz])e$/, ""],
];

function singular(word: string): string {
  return PLURALS.reduce(
    (result, [ending, replacement]) => result.replace(ending, replacement),
    word,
  );
}

function tokens(text: string): string[] {
  return (normalizeText(text).match(/[a-z0-9]+/g) ?? []).map(singular);
}

const RANGES = /\b(desde|ate|a partir|antes|depois|entre)\b/;
const SPANS = /\b((ultim|proxim)[oa]s (\d+ )?(dias|semanas|meses|anos)|trimestre|semestre)\b/;
const CURRENT_MONTH = /\b((n?es[st]e|d?es[st]e) mes|mes atual)\b/g;
const PREVIOUS_MONTH = /\b(mes passado|ultimo mes|mes anterior)\b/g;
const THIS_YEAR = /\b((n?es[st]e|d?es[st]e) ano|ano atual)\b/g;
const LAST_YEAR = /\bano passado\b/g;
const NUMERIC_MONTH = /\b(0?[1-9]|1[0-2])\/(20\d{2})\b/g;
const NO_PERIOD = { month: null, year: null, unclearPeriod: false };
const UNCLEAR = { month: null, year: null, unclearPeriod: true };

type Period = Pick<Search, "month" | "year" | "unclearPeriod">;
type Found = { months: (Month | number)[]; years: number[] };

function periodsNamed(text: string, today: Month): Found {
  const previous =
    today.month === 1
      ? { year: today.year - 1, month: 12 }
      : { year: today.year, month: today.month - 1 };
  const numeric = Array.from(text.match(NUMERIC_MONTH) ?? [], (found) => {
    const [month, year] = found.split("/").map(Number);
    return { month, year };
  });
  const rest = text.replace(NUMERIC_MONTH, " ");
  const times = (pattern: RegExp) => (rest.match(pattern) ?? []).length;

  return {
    months: [
      ...numeric,
      ...Array<Month>(times(PREVIOUS_MONTH)).fill(previous),
      ...Array<Month>(times(CURRENT_MONTH)).fill(today),
      ...MONTHS.flatMap((name, i) => (new RegExp(`\\b${name}\\b`).test(rest) ? [i + 1] : [])),
    ],
    years: [
      ...Array<number>(times(LAST_YEAR)).fill(today.year - 1),
      ...Array<number>(times(THIS_YEAR)).fill(today.year),
      ...Array.from(rest.match(/\b20\d{2}\b/g) ?? [], Number),
    ],
  };
}

function isUnclear(text: string, { months, years }: Found): boolean {
  if (SPANS.test(text) || months.length > 1 || years.length > 1) return true;
  return months.length + years.length > 0 && RANGES.test(text);
}

/**
 * One month or one year. A range or several periods are unclear: searching only part of one would
 * total less than was asked. A month without a year is its latest occurrence not in the future.
 */
function readPeriod(text: string, today: Month): Period {
  const found = periodsNamed(text, today);
  if (isUnclear(text, found)) return UNCLEAR;

  const [month] = found.months;
  const year = found.years[0] ?? null;
  if (month === undefined) return { ...NO_PERIOD, year };
  if (typeof month !== "number") return { ...month, unclearPeriod: false };

  const latest = month > today.month ? today.year - 1 : today.year;
  return { month, year: year ?? latest, unclearPeriod: false };
}

export function readSearch(query: string, people: string[], today: Month): Search {
  const text = normalizeText(query);
  const named = wordsIn(text, people);

  return {
    words: Array.from(
      new Set(
        unexplainedWords(text.replace(THIS_YEAR, " ").replace(LAST_YEAR, " "), [
          ...people,
          ...ASKING,
        ]).map(singular),
      ),
    ),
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

type Payers = { shares: SearchRecord["shares"]; value: number; aboutThem: boolean };

const sumShares = (shares: SearchRecord["shares"]) =>
  shares.reduce((sum, s) => sum + Math.round(s.amount * 100), 0) / 100;

/**
 * Whose money the row shows. "presente da Ana" may be a present for Ana that someone else paid:
 * it is listed with its full value, without being added.
 */
function payers(
  record: SearchRecord,
  found: Set<string>,
  person: string | null,
  personId: string | null,
): Payers | null {
  const everyone = () => record.totalAmount ?? sumShares(record.shares);
  if (!personId) return { shares: record.shares, value: everyone(), aboutThem: false };

  const own = record.shares.filter((s) => s.personId === personId);
  if (own.length > 0) return { shares: own, value: sumShares(own), aboutThem: false };

  const mentioned = person !== null && tokens(person).every((t) => found.has(t));
  return mentioned ? { shares: record.shares, value: everyone(), aboutThem: true } : null;
}

const countWords = (words: string[], found: Set<string>) =>
  words.filter((word) => found.has(word)).length;

/** `matches` decides, from how many searched words the description has, whether it is wanted. */
function toRow(
  record: SearchRecord,
  search: Search,
  personId: string | null,
  matches: (matched: number) => boolean,
): SearchRow | null {
  const found = new Set(tokens(record.description));
  const matched = countWords(search.words, found);
  if (!matches(matched) || !inPeriod(record, search)) return null;

  const paid = payers(record, found, search.person, personId);
  if (!paid) return null;

  return {
    description: record.description,
    date: record.date,
    endDate: record.endDate ?? null,
    categoryId: record.categoryId,
    personIds: paid.shares.map((s) => s.personId),
    amount: record.kind === "refund" ? -paid.value : paid.value,
    installments: record.installments ?? 1,
    matchesAll: !paid.aboutThem && matched === search.words.length,
  };
}

function collect(
  records: SearchRecord[],
  search: Search,
  personId: string | null,
  matches: (matched: number) => boolean,
): { rows: SearchRow[]; recurring: SearchRow[] } {
  const searched = search.words.length === 0 || search.unclearPeriod ? [] : records;
  const find = (recurring: boolean) =>
    searched
      .filter((r) => (r.kind === "recurring") === recurring)
      .flatMap((r) => toRow(r, search, personId, matches) ?? [])
      .sort(
        (a, b) =>
          Number(b.matchesAll) - Number(a.matchesAll) || b.date.getTime() - a.date.getTime(),
      );

  return { rows: find(false), recurring: find(true) };
}

export function searchExpenses(records: SearchRecord[], search: Search, personId: string | null) {
  return collect(records, search, personId, (matched) => matched > 0);
}

/** The rows the words say nothing about, which only their meaning could connect to the search. */
export function otherRows(records: SearchRecord[], search: Search, personId: string | null) {
  const others = collect(records, search, personId, (matched) => matched === 0);
  const unticked = (row: SearchRow) => ({ ...row, matchesAll: false });
  return { rows: others.rows.map(unticked), recurring: others.recurring.map(unticked) };
}

/** The searched words as the user wrote them, accents included, for the meaning search. */
export function searchPhrase(query: string, words: string[]): string {
  return query
    .split(/\s+/)
    .map((part) => part.replace(/^[?!.,;:"'()]+|[?!.,;:"'()]+$/g, ""))
    .filter((part) => tokens(part).some((token) => words.includes(token)))
    .join(" ");
}
