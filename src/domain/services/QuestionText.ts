/** Lower case without accents, so "Março" and "marco" compare equal. */
export function normalizeText(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** The whole word or name, singular or plural. A hyphenated word ("sexta-feira") is one word. */
function wordPattern(word: string): RegExp {
  const escaped = normalizeText(word).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![a-z0-9-])${escaped}s?(?![a-z0-9-])`, "g");
}

/** The given words or names that appear whole in an already normalized text. */
export function wordsIn(normalized: string, words: string[]): string[] {
  return words.filter((word) => normalized.match(wordPattern(word)) !== null);
}

export function removeWords(normalized: string, words: string[]): string {
  return words.reduce((text, word) => text.replace(wordPattern(word), " "), normalized);
}
