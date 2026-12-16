import { findWord, normalizeText, removeWords } from "./QuestionText";

export type CategoryMention =
  | { kind: "none" }
  | { kind: "one"; label: string }
  | { kind: "several" };

/** "Lazer > Restaurante (2)" is written in a question as "restaurante". */
function writtenName(label: string): string {
  return (label.split(" > ").pop() ?? label).replace(/ \(\d+\)$/, "");
}

/**
 * The category whose name the question writes out, so that no model has to choose it. "none" also
 * covers a name shared by several categories, which the words alone cannot settle.
 */
export function findMentionedCategory(
  question: string,
  labels: string[],
  people: string[] = [],
): CategoryMention {
  const text = removeWords(normalizeText(question), people);
  const found = labels
    .map((label) => ({ label, name: normalizeText(writtenName(label)) }))
    .filter(({ name }) => findWord(text, name));

  // "aluguel de carro" also contains "aluguel": the longer name is the one that was meant.
  const names = Array.from(new Set(found.map((f) => f.name)));
  const longest = names.filter(
    (name) => !names.some((other) => other !== name && findWord(other, name)),
  );
  if (longest.length > 1) return { kind: "several" };

  const matches = found.filter((f) => f.name === longest[0]);
  return matches.length === 1 ? { kind: "one", label: matches[0].label } : { kind: "none" };
}
