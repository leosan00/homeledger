/**
 * Measures how well local models interpret expense questions.
 *
 *   npm run chat:eval
 *   npm run chat:eval -- --model llama3.2:3b
 */
import { parseArgs } from "node:util";
import type { ExpenseQuery } from "../../src/domain/entities/ExpenseQuery";
import { OllamaQuestionInterpreter } from "../../src/infrastructure/llm/OllamaQuestionInterpreter";
import cases from "./cases.json";
import holdout from "./holdout.json";
import { type CaseResult, summarize } from "./score";

const DEFAULT_MODELS = ["llama3.2:3b", "qwen2.5:3b"];
/** Loading a model from disk can take much longer than answering with it. */
const WARM_UP_TIMEOUT_MS = 600_000;

const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";
const context = { categories: cases.categories, people: cases.people };

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** The interpreter wraps the real failure: a refused connection, an HTTP status or a timeout. */
function reason(error: unknown): string {
  const cause = error instanceof Error ? error.cause : undefined;
  return String(cause ?? error);
}

async function warmUp(model: string): Promise<boolean> {
  const started = Date.now();
  try {
    await new OllamaQuestionInterpreter(baseUrl, model, WARM_UP_TIMEOUT_MS).interpret(
      cases.cases[0].question,
      context,
    );
  } catch (error) {
    console.error(`Ollama unreachable at ${baseUrl}, or model ${model} is not pulled.`);
    console.error(`  ${reason(error)}`);
    return false;
  }
  console.log(`\n${model}: warm-up ${seconds(Date.now() - started)}`);
  return true;
}

async function runCases(model: string, list: { question: string; expected: object }[]): Promise<CaseResult[]> {
  const interpreter = new OllamaQuestionInterpreter(baseUrl, model);
  const results: CaseResult[] = [];

  for (const { question, expected } of list) {
    const started = Date.now();
    const actual = await interpreter.interpret(question, context).catch((error) => {
      console.error(`\n  ${question}: ${reason(error)}`);
      return null;
    });
    results.push({
      question,
      expected: expected as ExpenseQuery,
      actual,
      ms: Date.now() - started,
    });
    process.stdout.write(".");
  }
  return results;
}

function report(title: string, results: CaseResult[]): void {
  const s = summarize(results);
  console.log(
    `\n${title}: ${s.passed ? "PASS" : "FAIL"} - ${s.correct}/${s.total} correct, ` +
      `median ${seconds(s.medianMs)}, slowest ${seconds(s.maxMs)}, ${s.errors} errors`,
  );
  for (const failure of s.failures) {
    console.log(`  ${failure.question}`);
    console.log(`    expected ${JSON.stringify(failure.expected)}`);
    console.log(`    actual   ${JSON.stringify(failure.actual)}`);
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { model: { type: "string", multiple: true } } });

  for (const model of values.model ?? DEFAULT_MODELS) {
    if (!(await warmUp(model))) {
      process.exitCode = 1;
      continue;
    }
    report(model, await runCases(model, cases.cases));
    // Questions the prompt was not adjusted to. A much lower score here means it was overfitted.
    report(`${model}, unseen questions`, await runCases(model, holdout.cases));
  }
}

main();
