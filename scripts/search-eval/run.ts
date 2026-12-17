/**
 * Measures what the search finds and misses in your own data. Reads only.
 *
 *   copy scripts/search-eval/cases.example.json to cases.json, edit it, then: npm run search:eval
 */
import "./env";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createRepositories } from "../../src/app/api/_lib/repositories";
import { todayInBrazil } from "../../src/app/api/_lib/today";
import { searchExpensesUseCase } from "../../src/application/use-cases/SearchExpensesUseCase";
import { prisma } from "../../src/infrastructure/database/client";
import { OllamaDescriptionPicker } from "../../src/infrastructure/llm/OllamaDescriptionPicker";
import { CachedEmbedder, OllamaEmbedder } from "../../src/infrastructure/llm/OllamaEmbedder";
import { type Case, scoreSearch } from "./score";

const CASES = path.join(__dirname, "cases.json");

async function main(): Promise<void> {
  if (!existsSync(CASES)) {
    console.error("Copy scripts/search-eval/cases.example.json to cases.json and edit it.");
    process.exitCode = 1;
    return;
  }
  const { cases } = JSON.parse(readFileSync(CASES, "utf8")) as { cases: Case[] };
  const repositories = createRepositories();
  const embedder = new CachedEmbedder(
    new OllamaEmbedder(
      process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
      process.env.OLLAMA_EMBED_MODEL ?? "bge-m3",
    ),
  );

  await measure("words only", cases, repositories);
  await measure("words and meaning", cases, { ...repositories, embedder });
  const picker = new OllamaDescriptionPicker(
    process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
    process.env.OLLAMA_PICK_MODEL ?? "qwen2.5:3b",
  );
  await measure("with the assistant", cases, { ...repositories, embedder, picker }, true);
}

async function measure(
  method: string,
  cases: Case[],
  deps: Parameters<typeof searchExpensesUseCase>[1],
  pick = false,
): Promise<void> {
  let slowest = 0;
  const total = { found: 0, foundUnticked: 0, missed: 0, unrelated: 0, extra: 0 };
  console.log(`\n== ${method}`);

  for (const { query, expected } of cases) {
    const started = Date.now();
    const input = { query, today: todayInBrazil(new Date()), pick };
    const answer = await searchExpensesUseCase(input, deps);
    slowest = Math.max(slowest, Date.now() - started);
    if (answer.relatedUnavailable) throw new Error("The embedding model is unavailable.");
    if (answer.assistant === "unavailable") throw new Error("The chat model is unavailable.");

    const rows = [...answer.rows, ...answer.related, ...answer.recurring];
    const names = (ticked: boolean) =>
      rows.filter((r) => r.matchesAll === ticked).map((r) => r.description);
    const score = scoreSearch(expected, names(true), names(false));

    total.found += score.found;
    total.foundUnticked += score.foundUnticked;
    total.missed += score.missed.length;
    total.unrelated += score.unrelated.length;
    total.extra += score.extra.length;

    console.log(`\n${query}: ${score.found} found, ${score.foundUnticked} found unticked`);
    for (const d of score.missed) console.log(`  missed:    ${d}`);
    for (const d of score.unrelated) console.log(`  unrelated: ${d}`);
  }

  console.log(
    `\n${method}: ${total.found} right ticked, ${total.unrelated} wrong ticked, ` +
      `${total.foundUnticked} right unticked, ${total.extra} wrong unticked, ` +
      `${total.missed} expected texts not listed, slowest ${(slowest / 1000).toFixed(1)} s`,
  );
}

main().finally(() => prisma.$disconnect());
