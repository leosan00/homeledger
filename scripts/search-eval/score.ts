import { normalizeText } from "../../src/domain/services/QuestionText";

export type Case = { query: string; expected: string[] };

export type Score = {
  found: number;
  foundUnticked: number;
  missed: string[];
  unrelated: string[];
  /** Listed unticked without being expected: noise to read through, not a wrong total. */
  extra: string[];
};

/**
 * A description is wanted when it contains an expected text, so "jogo" covers "Jogos de mesa".
 * Compares descriptions, so repeated rows count once.
 */
export function scoreSearch(expected: string[], ticked: string[], unticked: string[]): Score {
  const terms = expected.map(normalizeText);
  const wanted = (description: string) =>
    terms.some((term) => normalizeText(description).includes(term));
  const distinct = (list: string[]) =>
    Array.from(new Map(list.map((d) => [normalizeText(d), d])).values());
  const [on, off] = [distinct(ticked), distinct(unticked)];
  const listed = [...on, ...off].map(normalizeText);

  return {
    found: on.filter(wanted).length,
    foundUnticked: off.filter(wanted).length,
    missed: expected.filter((term) => !listed.some((d) => d.includes(normalizeText(term)))),
    unrelated: on.filter((d) => !wanted(d)),
    extra: off.filter((d) => !wanted(d)),
  };
}
