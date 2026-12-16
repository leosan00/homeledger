import { z } from "zod";
import { type ExpenseQuery, UNKNOWN, UNSUPPORTED_QUERY } from "../../domain/entities/ExpenseQuery";
import { AssistantUnavailableError } from "../../domain/errors";
import type {
  InterpreterContext,
  IQuestionInterpreter,
} from "../../domain/repositories/IQuestionInterpreter";

const ResponseSchema = z.object({
  action: z.enum(["total", "unsupported"]),
  category: z.string().nullable(),
  month: z.number().int().min(1).max(12).nullable(),
  year: z.number().int().nullable(),
  relativeMonth: z.enum(["current", "previous"]).nullable(),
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
      month: { type: ["integer", "null"] },
      year: { type: ["integer", "null"] },
      relativeMonth: { type: ["string", "null"], enum: ["current", "previous", null] },
      person: nameSchema(people),
    },
    required: ["action", "category", "month", "year", "relativeMonth", "person"],
  };
}

function systemPrompt({ categories, people }: InterpreterContext): string {
  return `You turn a question about household expenses, written in Brazilian Portuguese, into JSON.
Do not answer the question.

Categories: ${JSON.stringify(categories)}
People: ${JSON.stringify(people)}

Fields:
- action: "total" when the question asks how much was spent in one single month. Otherwise "unsupported".
- category: the listed category the question is about. null when it is about all expenses. "${UNKNOWN}" when it asks about something that matches no listed category.
A word that clearly belongs to a listed category is that category, for example pizza for a restaurants category or bus fare for a transport category.
- month: 1-12 when a month is named, else null.
- year: only when a year is written, else null.
- relativeMonth: "current" for this month, "previous" for last month, else null.
- person: the listed person named in the question. null when no person is named. "${UNKNOWN}" when the named person is not listed.

Always "unsupported": totals for a whole year or a range of months, comparisons, income or salary, searches for a specific shop or brand, and anything that is not about expenses.`;
}

function isKnown(name: string | null, names: string[]): boolean {
  return name === null || name === UNKNOWN || names.includes(name);
}

function toQuery(content: string, context: InterpreterContext): ExpenseQuery {
  let json: unknown;
  try {
    json = JSON.parse(content);
  } catch {
    return UNSUPPORTED_QUERY;
  }

  const parsed = ResponseSchema.safeParse(json);
  if (!parsed.success || parsed.data.action === "unsupported") return UNSUPPORTED_QUERY;

  const { category, person, month, year } = parsed.data;
  const yearOnly = year !== null && month === null;
  const invented = !isKnown(category, context.categories) || !isKnown(person, context.people);
  return yearOnly || invented ? UNSUPPORTED_QUERY : parsed.data;
}

export class OllamaQuestionInterpreter implements IQuestionInterpreter {
  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
    private readonly timeoutMs: number = 120_000,
  ) {}

  async interpret(question: string, context: InterpreterContext): Promise<ExpenseQuery> {
    return toQuery(await this.ask(question, context), context);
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
