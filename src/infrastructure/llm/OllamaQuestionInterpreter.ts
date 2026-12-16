import { z } from "zod";
import { type ExpenseQuery, UNKNOWN, UNSUPPORTED_QUERY } from "../../domain/entities/ExpenseQuery";
import { AssistantUnavailableError } from "../../domain/errors";
import type {
  InterpreterContext,
  IQuestionInterpreter,
} from "../../domain/repositories/IQuestionInterpreter";
import { findMentionedCategory } from "../../domain/services/CategoryMention";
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
Dates are handled elsewhere: ignore them.
"unsupported": income or salary, a specific shop or brand, and anything that is not about expenses.

Examples, for other lists with the categories "Pets" and "Viagem" and the person "Bia":
"quanto foi a ração do cachorro?" -> {"action":"total","subject":"ração do cachorro","category":"Pets","person":null}
"quanto gastei?" -> {"action":"total","subject":null,"category":null,"person":null}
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

/**
 * Small models add people nobody mentioned, so a listed person counts only when the question names
 * them. Returns undefined when it names more than one.
 */
function namedPerson(
  question: string,
  people: string[],
  fromModel: string | null,
): string | null | undefined {
  const named = wordsIn(normalizeText(question), people);
  if (named.length > 1) return undefined;
  return named[0] ?? (fromModel === UNKNOWN ? UNKNOWN : null);
}

/**
 * A category written in the question wins. Otherwise the model's choice stands, as long as the
 * question says what it is about. Returns undefined when no single answer can be trusted.
 */
function chooseCategory(
  question: string,
  context: InterpreterContext,
  reply: { subject: string | null; category: string | null },
): string | null | undefined {
  const mention = findMentionedCategory(question, context.categories, context.people);
  if (mention.kind === "several") return undefined;
  if (mention.kind === "one") return mention.label;

  const subject = checkSubject(question, reply.subject, context.people);
  if (subject === "invented" || !isKnown(reply.category, context.categories)) return undefined;
  return subject === "none" ? null : reply.category;
}

function toQuery(
  content: string,
  question: string,
  context: InterpreterContext,
  dates: QuestionDates,
): ExpenseQuery {
  const reply = parseReply(content);
  if (!reply || reply.action === "unsupported") return UNSUPPORTED_QUERY;

  const category = chooseCategory(question, context, reply);
  const person = isKnown(reply.person, context.people)
    ? namedPerson(question, context.people, reply.person)
    : undefined;
  if (category === undefined || person === undefined) return UNSUPPORTED_QUERY;

  return { action: "total", category, person, ...dates };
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
