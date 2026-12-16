/** Lower case without accents, so "Março" and "marco" compare equal. */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function wordPattern(word: string): RegExp {
  const escaped = normalizeText(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "g");
}

/** The given words or names that appear whole in an already normalized text. */
export function wordsIn(normalized: string, words: string[]): string[] {
  return words.filter((word) => wordPattern(word).test(normalized));
}

/** Whether an already normalized text has the name as whole words, in the singular or plural. */
export function findWord(normalized: string, name: string): boolean {
  const singular = wordPattern(name).source.replace("(?![a-z0-9])", "s?(?![a-z0-9])");
  return new RegExp(singular).test(normalized);
}

export function removeWords(normalized: string, words: string[]): string {
  return words.reduce((text, word) => text.replace(wordPattern(word), " "), normalized);
}
