import { removeRangePhrases } from "./QuestionDates";
import { normalizeText, removeWords } from "./QuestionText";

/** Words that ask about spending without saying what, who or when. */
const FILLER = (
  "a o as os um uma de do da dos das em no na nos nas com para por e que qual quais quanto quanta " +
  "quantos total tudo todo toda todos todas ao gasto gastos gastei gastou gastamos gastar despesa " +
  "despesas compra compras conta foi foram veio saiu deixei paguei pagou pago valor dinheiro reais me " +
  "diz mostra meu minha meus minhas mes pessoa pessoas categoria categorias " +
  "janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro"
).split(" ");

const DATE_PHRASES = /\b((n?es[st]e|d?es[st]e) mes|mes (atual|passado|anterior)|ultimo mes)\b/g;
const YEARS = /\b(0?[1-9]|1[0-2])\/20\d{2}\b|\b20\d{2}\b/g;

/**
 * The words of a question that neither ask nor date it and are not among `explained`. A total is
 * only trustworthy when there are none: each one may narrow or change what was asked.
 */
export function unexplainedWords(question: string, explained: string[]): string[] {
  const text = removeRangePhrases(normalizeText(question))
    .replace(DATE_PHRASES, " ")
    .replace(YEARS, " ");
  const rest = removeWords(text, [...explained.filter(Boolean), ...FILLER]);
  return rest.match(/[a-z0-9]+/g) ?? [];
}
