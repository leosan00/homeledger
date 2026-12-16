import { z } from "zod";
import { type ExpenseQuery, UNKNOWN, UNSUPPORTED_QUERY } from "../../domain/entities/ExpenseQuery";
import { AssistantUnavailableError } from "../../domain/errors";
import type {
  InterpreterContext,
  IQuestionInterpreter,
} from "../../domain/repositories/IQuestionInterpreter";
import { type QuestionDates, readQuestionDates } from "../../domain/services/QuestionDates";
import { normalizeText, wordsIn } from "../../domain/services/QuestionText";

const ResponseSchema = z.object({
  action: z.enum(["total", "unsupported"]),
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
      category: nameSchema(categories),
      person: nameSchema(people),
    },
    required: ["action", "category", "person"],
  };
}

function systemPrompt({ categories, people }: InterpreterContext): string {
  return `You turn a question about household expenses, written in Brazilian Portuguese, into JSON.
Do not answer the question.

Categories: ${JSON.stringify(categories)}
People: ${JSON.stringify(people)}

Fields:
- action: "total" when the question asks how much was spent. Otherwise "unsupported".
- category: the listed category the question is about. null when it is about all expenses. "${UNKNOWN}" when it asks about something that matches no listed category.
- person: the listed person named in the question. null when no person is named. "${UNKNOWN}" when the named person is not listed.

A word that clearly belongs to a listed category is that category.
Dates are handled elsewhere: ignore them.
"unsupported": income or salary, a specific shop or brand, and anything that is not about expenses.

Examples, for other lists with the categories "Pets" and "Viagem" and the person "Bia":
"quanto foi a ração do cachorro?" -> {"action":"total","category":"Pets","person":null}
"quanto gastei?" -> {"action":"total","category":null,"person":null}
"quanto a Bia pagou de hotel?" -> {"action":"total","category":"Viagem","person":"Bia"}
"gastos com academia" -> {"action":"total","category":"${UNKNOWN}","person":null}
"quanto ganhei de salário?" -> {"action":"unsupported","category":null,"person":null}`;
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

function toQuery(
  content: string,
  question: string,
  context: InterpreterContext,
  dates: QuestionDates,
): ExpenseQuery {
  const reply = parseReply(content);
  if (!reply || reply.action === "unsupported") return UNSUPPORTED_QUERY;

  const { category } = reply;
  const invented = !isKnown(category, context.categories) || !isKnown(reply.person, context.people);
  const person = namedPerson(question, context.people, reply.person);
  if (invented || person === undefined) return UNSUPPORTED_QUERY;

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
