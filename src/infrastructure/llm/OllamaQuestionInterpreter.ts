import { z } from "zod";
import { type ExpenseQuery, UNKNOWN, UNSUPPORTED_QUERY } from "../../domain/entities/ExpenseQuery";
import { AssistantUnavailableError } from "../../domain/errors";
import type {
  InterpreterContext,
  IQuestionInterpreter,
} from "../../domain/repositories/IQuestionInterpreter";
import { findMentionedCategory, writtenName } from "../../domain/services/CategoryMention";
import { unexplainedWords } from "../../domain/services/QuestionCoverage";
import { type QuestionDates, readQuestionDates } from "../../domain/services/QuestionDates";
import { checkSubject } from "../../domain/services/QuestionSubject";
import { normalizeText, wordsIn } from "../../domain/services/QuestionText";

const ResponseSchema = z.object({
  action: z.enum(["total", "unsupported"]),
  subject: z.string().nullable(),
  category: z.string().nullable(),
  person: z.string().nullable(),
});

function nameSchema(names: string[]) {
  return { type: ["string", "null"], enum: [...names, UNKNOWN, null] };
}

function formatSchema({ categories, people }: InterpreterContext) {
  return {
    type: "object",
    properties: {
      action: { type: "string", enum: ["total", "unsupported"] },
      subject: { type: ["string", "null"] },
      category: nameSchema(categories),
      person: nameSchema(people),
    },
    required: ["action", "subject", "category", "person"],
  };
}

function systemPrompt({ categories, people }: InterpreterContext): string {
  return `You turn a question about household expenses, written in Brazilian Portuguese, into JSON.
Do not answer the question.

Categories: ${JSON.stringify(categories)}
People: ${JSON.stringify(people)}

Fields:
- action: "total" when the question asks how much was spent. Otherwise "unsupported".
- subject: the words copied from the question that name what was bought or paid for. null when it asks about all expenses.
- category: the listed category for the subject. null when subject is null. "${UNKNOWN}" when it asks about something that matches no listed category.
- person: the listed person named in the question. null when no person is named. "${UNKNOWN}" when the named person is not listed.

A word that clearly belongs to a listed category is that category.
Dates are handled elsewhere: ignore them. Any period is fine: a month, several months or a year.
"unsupported": income or salary, a specific shop or brand, and anything that is not about expenses.

Examples, for other lists with the categories "Pets" and "Viagem" and the person "Bia":
"quanto foi a ração do cachorro?" -> {"action":"total","subject":"ração do cachorro","category":"Pets","person":null}
"quanto gastei?" -> {"action":"total","subject":null,"category":null,"person":null}
"quanto gastei em 2030?" -> {"action":"total","subject":null,"category":null,"person":null}
"quanto a Bia pagou de hotel?" -> {"action":"total","subject":"hotel","category":"Viagem","person":"Bia"}
"gastos com academia" -> {"action":"total","subject":"academia","category":"${UNKNOWN}","person":null}
"quanto ganhei de salário?" -> {"action":"unsupported","subject":null,"category":null,"person":null}`;
}

function isKnown(name: string | null, names: string[]): boolean {
  return name === null || name === UNKNOWN || names.includes(name);
}

function parseReply(content: string) {
  try {
    return ResponseSchema.safeParse(JSON.parse(content)).data;
  } catch {
    return undefined;
  }
}

type Reading = { category: string | null; words: string };
type Reply = { subject: string | null; category: string | null; person: string | null };

/**
 * The category, with the words of the question it accounts for. A category written in the question
 * wins over the model's choice. Returns undefined when the question points at several.
 */
function readCategory(
  question: string,
  context: InterpreterContext,
  reply: Reply,
): Reading | undefined {
  const mention = findMentionedCategory(question, context.categories, context.people);
  if (mention.kind === "several") return undefined;
  if (mention.kind === "one") {
    return { category: mention.label, words: writtenName(mention.label) };
  }

  const subject = reply.subject ?? "";
  return checkSubject(question, subject, context.people) === "named"
    ? { category: reply.category ?? UNKNOWN, words: subject }
    : { category: null, words: "" };
}

/**
 * Totals only when every word of the question is accounted for. A leftover word may be a person or
 * a category that does not exist, which is reported when the model saw it too.
 */
function toTotal(
  question: string,
  context: InterpreterContext,
  reply: Reply,
  { category, words }: Reading,
) {
  const [person = null, second] = wordsIn(normalizeText(question), context.people);
  if (second) return undefined;

  const leftover = unexplainedWords(question, [...context.people, words]);
  if (leftover.length === 0) return { category, person };
  if (reply.person === UNKNOWN && !person) return { category, person: UNKNOWN };
  return reply.category === UNKNOWN ? { category: UNKNOWN, person } : undefined;
}

/**
 * A range with nothing but asking words around it is everything spent. The small model tends to
 * refuse it, and the words alone settle it.
 */
function plainRange(question: string, context: InterpreterContext, dates: QuestionDates) {
  const [person = null, second] = wordsIn(normalizeText(question), context.people);
  if (!dates.period || second || unexplainedWords(question, context.people).length > 0) {
    return UNSUPPORTED_QUERY;
  }
  return { action: "total" as const, category: null, person, ...dates };
}

function toQuery(
  content: string,
  question: string,
  context: InterpreterContext,
  dates: QuestionDates,
): ExpenseQuery {
  const reply = parseReply(content);
  if (!reply) return UNSUPPORTED_QUERY;
  if (reply.action === "unsupported") return plainRange(question, context, dates);
  if (!isKnown(reply.category, context.categories) || !isKnown(reply.person, context.people)) {
    return UNSUPPORTED_QUERY;
  }

  const reading = readCategory(question, context, reply);
  const total = reading && toTotal(question, context, reply, reading);
  return total ? { action: "total", ...total, ...dates } : UNSUPPORTED_QUERY;
}

export class OllamaQuestionInterpreter implements IQuestionInterpreter {
  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
    private readonly timeoutMs: number = 120_000,
  ) {}

  async interpret(question: string, context: InterpreterContext): Promise<ExpenseQuery> {
    const dates = readQuestionDates(question, context.people);
    if (!dates) return UNSUPPORTED_QUERY;

    return toQuery(await this.ask(question, context), question, context, dates);
  }

  private async ask(question: string, context: InterpreterContext): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(this.timeoutMs),
        body: JSON.stringify({
          model: this.model,
          stream: false,
          keep_alive: "30m",
          format: formatSchema(context),
          options: { temperature: 0 },
          messages: [
            { role: "system", content: systemPrompt(context) },
            { role: "user", content: question },
          ],
        }),
      });
      if (!response.ok) throw new Error(`Ollama answered ${response.status}`);

      const data = await response.json();
      return String(data?.message?.content ?? "");
    } catch (cause) {
      throw new AssistantUnavailableError({ cause });
    }
  }
}
