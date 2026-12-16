import { normalizeText, removeWords, wordsIn } from "./QuestionText";

export type CategoryMention =
  | { kind: "none" }
  | { kind: "one"; label: string }
  | { kind: "several" };

/** "Lazer > Restaurante (2)" is written in a question as "restaurante". */
export function writtenName(label: string): string {
  return (label.split(" > ").pop() ?? label).replace(/ \(\d+\)$/, "");
}

/**
 * The category whose name the question writes out, so that no model has to choose it. "several"
 * covers both two names and one name shared by two categories: neither can be totalled as asked.
 */
export function findMentionedCategory(
  question: string,
  labels: string[],
  people: string[] = [],
): CategoryMention {
  const text = removeWords(normalizeText(question), people);
  const found = labels
    .map((label) => ({ label, name: normalizeText(writtenName(label)) }))
    .filter(({ name }) => wordsIn(text, [name]).length > 0);

  // "aluguel de carro" also contains "aluguel": the longer name is the one that was meant.
  const names = Array.from(new Set(found.map((f) => f.name)));
  const longest = names.filter(
    (name) => !names.some((other) => other !== name && wordsIn(other, [name]).length > 0),
  );
  if (longest.length > 1) return { kind: "several" };

  const matches = found.filter((f) => f.name === longest[0]);
  if (matches.length === 0) return { kind: "none" };
  return matches.length === 1 ? { kind: "one", label: matches[0].label } : { kind: "several" };
}
