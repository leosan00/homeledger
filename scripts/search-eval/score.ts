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

/** Compares descriptions, so repeated rows count once. */
export function scoreSearch(expected: string[], ticked: string[], unticked: string[]): Score {
  const set = (list: string[]) => new Set(list.map(normalizeText));
  const [wanted, on, off] = [set(expected), set(ticked), set(unticked)];
  const unexpected = (list: string[]) =>
    Array.from(
      new Map(
        list.filter((d) => !wanted.has(normalizeText(d))).map((d) => [normalizeText(d), d]),
      ).values(),
    );

  return {
    found: Array.from(wanted).filter((d) => on.has(d)).length,
    foundUnticked: Array.from(wanted).filter((d) => !on.has(d) && off.has(d)).length,
    missed: expected.filter((d) => !on.has(normalizeText(d)) && !off.has(normalizeText(d))),
    unrelated: unexpected(ticked),
    extra: unexpected(unticked),
  };
}
