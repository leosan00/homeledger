import { AssistantUnavailableError } from "../../domain/errors";
import type { IEmbedder } from "../../domain/repositories/IEmbedder";

const BATCH = 64;

export class OllamaEmbedder implements IEmbedder {
  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
    private readonly timeoutMs = 120_000,
  ) {}

  async embed(texts: string[]): Promise<number[][]> {
    const vectors: number[][] = [];
    for (let start = 0; start < texts.length; start += BATCH) {
      vectors.push(...(await this.embedBatch(texts.slice(start, start + BATCH))));
    }
    return vectors;
  }

  private async embedBatch(input: string[]): Promise<number[][]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/embed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: this.model, input, keep_alive: "30m" }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      if (!response.ok) throw new Error(`Ollama answered ${response.status}`);

      const { embeddings } = (await response.json()) as { embeddings?: number[][] };
      if (embeddings?.length !== input.length) throw new Error("Ollama sent too few vectors");
      return embeddings;
    } catch (error) {
      throw new AssistantUnavailableError({ cause: error });
    }
  }
}

/** Keeps each text's vector in memory, so that descriptions are embedded once per server run. */
export class CachedEmbedder implements IEmbedder {
  private readonly vectors = new Map<string, number[]>();

  constructor(private readonly embedder: IEmbedder) {}

  async embed(texts: string[]): Promise<number[][]> {
    const missing = Array.from(new Set(texts)).filter((text) => !this.vectors.has(text));
    if (missing.length > 0) {
      const found = await this.embedder.embed(missing);
      for (let i = 0; i < missing.length; i++) this.vectors.set(missing[i], found[i]);
    }
    return texts.map((text) => this.vectors.get(text) as number[]);
  }
}
