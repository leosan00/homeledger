// Saying what the text is (an expense) found clearly more than the bare text did.
export const queryText = (phrase: string) => `despesa com ${phrase}`;
export const descriptionText = (description: string) => `despesa: ${description}`;

const dot = (a: number[], b: number[]) => a.reduce((sum, value, i) => sum + value * b[i], 0);

/** Cosine similarity: 1 for the same direction, 0 for unrelated. */
function similarity(a: number[], b: number[]): number {
  return dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
}

/**
 * The descriptions closest in meaning to the query. There is no cut-off score, because those of
 * right and wrong descriptions overlap: the user confirms each one.
 */
export function closestDescriptions(
  query: number[],
  descriptions: string[],
  vectors: number[][],
  limit: number,
): string[] {
  return descriptions
    .map((description, i) => ({ description, score: similarity(query, vectors[i]) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((d) => d.description);
}
