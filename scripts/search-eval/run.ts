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
  const total = { expected: 0, found: 0, foundUnticked: 0, missed: 0, unrelated: 0 };

  for (const { query, expected } of cases) {
    const answer = await searchExpensesUseCase(
      { query, today: todayInBrazil(new Date()) },
      repositories,
    );
    const rows = [...answer.rows, ...answer.recurring];
    const names = (ticked: boolean) =>
      rows.filter((r) => r.matchesAll === ticked).map((r) => r.description);
    const score = scoreSearch(expected, names(true), names(false));

    total.expected += new Set(expected).size;
    total.found += score.found;
    total.foundUnticked += score.foundUnticked;
    total.missed += score.missed.length;
    total.unrelated += score.unrelated.length;

    console.log(`\n${query}: ${score.found} found, ${score.foundUnticked} found unticked`);
    for (const d of score.missed) console.log(`  missed:    ${d}`);
    for (const d of score.unrelated) console.log(`  unrelated: ${d}`);
  }

  console.log(
    `\nword search: ${total.found} of ${total.expected} found, ${total.foundUnticked} more unticked, ` +
      `${total.missed} missed, ${total.unrelated} unrelated`,
  );
}

main().finally(() => prisma.$disconnect());
