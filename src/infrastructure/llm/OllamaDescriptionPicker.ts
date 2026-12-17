import { AssistantUnavailableError } from "../../domain/errors";
import type { IDescriptionPicker, PickItem } from "../../domain/repositories/IDescriptionPicker";

const SYSTEM = [
  "A household searches its own expenses. You get what was searched and a numbered list of",
  "expense descriptions, in Portuguese. Return the numbers of the expenses that are what was",
  "searched, even when written with other words. Leave out expenses that are only about a related",
  'thing. For example, searching "cachorro" matches "Ração" but not "Cachorro-quente".',
  "Return an empty list when none matches.",
].join(" ");

/** The reply lists the numbers that match, out of a list of one. */
const FORMAT = {
  type: "object",
  properties: { matches: { type: "array", items: { type: "integer", enum: [1] } } },
  required: ["matches"],
};

function question(search: string, { description, category }: PickItem): string {
  const about = category ? ` (category: ${category})` : "";
  return `Search: ${search}\n1. ${description}${about}`;
}

function isMatch(content: string): boolean {
  try {
    const { matches } = JSON.parse(content);
    return Array.isArray(matches) && matches.includes(1);
  } catch {
    return false;
  }
}

/**
 * One call per item: given a whole list, the small models tested ticked almost everything or
 * nothing.
 */
export class OllamaDescriptionPicker implements IDescriptionPicker {
  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
    private readonly timeoutMs = 120_000,
  ) {}

  async pick(search: string, items: PickItem[]): Promise<number[]> {
    const positions: number[] = [];
    for (let i = 0; i < items.length; i++) {
      if (isMatch(await this.ask(search, items[i]))) positions.push(i);
    }
    return positions;
  }

  private async ask(search: string, item: PickItem): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(this.timeoutMs),
        body: JSON.stringify({
          model: this.model,
          stream: false,
          keep_alive: "30m",
          format: FORMAT,
          options: { temperature: 0 },
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: question(search, item) },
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
