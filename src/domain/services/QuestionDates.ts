import type { ExpenseQuery } from "../entities/ExpenseQuery";
import { normalizeText, removeWords } from "./QuestionText";

export type QuestionDates = Pick<ExpenseQuery, "month" | "year" | "relativeMonth">;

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

/**
 * The single month a Portuguese question is about. All fields are null when it names none, and the
 * result is null when it asks about a period that cannot be totalled.
 */
export function readQuestionDates(question: string, people: string[] = []): QuestionDates | null {
  const text = removeWords(normalizeText(question), people);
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
