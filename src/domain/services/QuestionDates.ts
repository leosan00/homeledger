import type { ExpenseQuery, Period } from "../entities/ExpenseQuery";
import { normalizeText, removeWords } from "./QuestionText";

export type QuestionDates = Pick<ExpenseQuery, "month" | "year" | "relativeMonth" | "period">;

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
const CURRENT = /\b((n?es[st]e|d?es[st]e) mes|mes atual)\b/;
const PREVIOUS = /\b(mes passado|ultimo mes|mes anterior)\b/;
/** Periods other than one month, and days. */
const OTHER_PERIODS =
  /\b(ano (passado|atual)|(es[st]e|n?es[st]e) ano|anos|meses|semanas?|quinzena|bimestre|trimestre|semestre|hoje|ontem|anteontem|dia \d+|(mes que vem|proximo mes))\b|\b\d{1,2}\/\d{1,2}\b(?!\/)/;
/** Ranges, comparisons, exclusions, averages, amounts and days: none is a plain month total. */
const QUALIFIERS =
  /\b(desde|ate|a partir|antes|depois|medi[ao]|comparad[ao]|versus|mais que|menos|sem|exceto|fora|tirando|acima|abaixo|retrasad[ao]|passou|dias|sabado|domingo|segunda|terca|quarta|quinta|sexta|inicio|fim|natal)\b|\d{1,2}\/\d{1,2}\/\d{2,4}/;
const NUMERIC_MONTH = /\b(0?[1-9]|1[0-2])\/(20\d{2})\b/;

function namedMonths(text: string): number[] {
  return MONTHS.flatMap((name, i) => (new RegExp(`\\b${name}\\b`).test(text) ? [i + 1] : []));
}

function relativeMonths(text: string): ("current" | "previous")[] {
  const found: ("current" | "previous")[] = [];
  if (CURRENT.test(text)) found.push("current");
  if (PREVIOUS.test(text)) found.push("previous");
  return found;
}

const MONTH = `(${MONTHS.join("|")})`;
const COUNTS = "dois tres quatro cinco seis sete oito nove dez onze doze".split(" ");
const MAX_LAST_MONTHS = 24;
const monthNumber = (name: string) => MONTHS.indexOf(name) + 1;
const optionalYear = (year: string | undefined) => (year ? Number(year) : null);

type Phrase = { pattern: RegExp; read: (found: string[]) => Period | null };

/** Ways of naming more than one month. */
const RANGE_PHRASES: Phrase[] = [
  {
    pattern: new RegExp(`\\bultimos (\\d{1,2}|${COUNTS.join("|")}) meses\\b`),
    read: ([, count]) => {
      const months = Number(count) || COUNTS.indexOf(count) + 2;
      return months >= 1 && months <= MAX_LAST_MONTHS && count !== "0"
        ? { kind: "last", months }
        : null;
    },
  },
  {
    pattern: new RegExp(
      `\\b(?:de ${MONTH} (?:a|ate)|entre ${MONTH} e) ${MONTH}(?: de (20\\d\\d))?\\b`,
    ),
    read: ([, from, between, to, year]) => ({
      kind: "between",
      from: monthNumber(from ?? between),
      to: monthNumber(to),
      year: optionalYear(year),
    }),
  },
  {
    pattern: new RegExp(`\\bdesde ${MONTH}(?: de (20\\d\\d))?\\b`),
    read: ([, month, year]) => ({
      kind: "since",
      month: monthNumber(month),
      year: optionalYear(year),
    }),
  },
  {
    pattern: /\b((es[st]e|n?es[st]e|d?es[st]e) ano|ano atual)\b/,
    read: () => ({ kind: "year", year: "current" }),
  },
  { pattern: /\bano passado\b/, read: () => ({ kind: "year", year: "previous" }) },
];

/** A year on its own. Beside a month, it only says which month. */
const YEAR_ALONE: Phrase = {
  pattern: /\b(20\d\d)\b/,
  read: ([, year]) => ({ kind: "year", year: Number(year) }),
};

function phrasesFor(text: string): Phrase[] {
  const dated =
    namedMonths(text).length > 0 || relativeMonths(text).length > 0 || NUMERIC_MONTH.test(text);
  return dated ? RANGE_PHRASES : [...RANGE_PHRASES, YEAR_ALONE];
}

/** The text without the words that name a range, so that they are not read as something else. */
export function removeRangePhrases(text: string): string {
  return phrasesFor(text).reduce((rest, { pattern }) => rest.replace(pattern, " "), text);
}

/** One month, all null when the text names none, or null when it cannot be totalled. */
function readMonth(text: string): QuestionDates | null {
  if (OTHER_PERIODS.test(text) || QUALIFIERS.test(text)) return null;

  const numeric = NUMERIC_MONTH.exec(text);
  const months = numeric ? [...namedMonths(text), Number(numeric[1])] : namedMonths(text);
  const relative = relativeMonths(text);
  if (months.length + relative.length > 1) return null;

  const year = /\b20\d{2}\b/.exec(text);
  if (year && months.length === 0) return null;

  return {
    month: months[0] ?? null,
    year: year ? Number(year[0]) : null,
    relativeMonth: relative[0] ?? null,
  };
}

/** A range, which must be the only thing the text says about time. */
function readRange(text: string, { pattern, read }: Phrase): QuestionDates | null {
  const found = pattern.exec(text);
  const period = found && read(found);
  const rest = readMonth(text.replace(pattern, " "));
  const onlyDate = rest && rest.month === null && rest.relativeMonth === null;
  return period && onlyDate ? { ...rest, period } : null;
}

/**
 * The month or range a Portuguese question is about. All fields are empty when it names none, and
 * the result is null when it asks about a period that cannot be totalled.
 */
export function readQuestionDates(question: string, people: string[] = []): QuestionDates | null {
  const text = removeWords(normalizeText(question), people);
  const range = phrasesFor(text).find(({ pattern }) => pattern.test(text));
  return range ? readRange(text, range) : readMonth(text);
}
