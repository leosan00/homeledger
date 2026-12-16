import { unexplainedWords } from "./QuestionCoverage";
import { normalizeText, wordsIn } from "./QuestionText";

/**
 * What the model says a question is about, checked against the question. "none" means it is about
 * all expenses; "invented" means the model named something the question does not say.
 */
export function checkSubject(
  question: string,
  subject: string | null,
  people: string[],
): "none" | "named" | "invented" {
  if (unexplainedWords(subject ?? "", people).length === 0) return "none";

  return wordsIn(normalizeText(question), [subject ?? ""]).length > 0 ? "named" : "invented";
}
