import { normalizeText, removeWords, wordsIn } from "./QuestionText";

/** Words that ask about spending or time without naming what was bought. */
const FILLER = (
  "a o as os um uma de do da dos das em no na nos nas com para por e que qual quais " +
  "quanto quanta quantos total gasto gastos gastei gastou gastamos gastar despesa despesas " +
  "foi foram saiu paguei pagou pago valor dinheiro reais me diz meu minha este esse neste nesse " +
  "deste desse mes passado ultimo atual anterior ano " +
  "janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro"
).split(" ");

/**
 * What the model says a question is about, checked against the question. "none" means it is about
 * all expenses; "invented" means the model named something the question does not say.
 */
export function checkSubject(
  question: string,
  subject: string | null,
  people: string[],
): "none" | "named" | "invented" {
  const words = removeWords(normalizeText(subject ?? ""), [...FILLER, ...people]);
  if (!/[a-z]/.test(words)) return "none";

  return wordsIn(normalizeText(question), [subject ?? ""]).length > 0 ? "named" : "invented";
}
