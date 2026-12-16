# Chat Assistant (Stages 0 and 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Measure local models on real questions, then add a `/chat` page that answers expense totals by month and category.

**Architecture:** A model served by Ollama turns a question into an `ExpenseQuery`; pure domain code resolves the month and category and sums what the existing monthly view returns. The evaluation script and the app use the same interpreter.

**Tech Stack:** Next.js 14, TypeScript strict, zod, Prisma, Jest, Ollama `/api/chat` with `format`, `tsx` (new dev dependency, for the script).

**Spec:** `docs/superpowers/specs/2026-12-16-chat-assistant-design.md`

## Global Constraints

- The model never writes SQL and never does arithmetic. No cloud LLM APIs. The chat only reads.
- Models measured: `llama3.2:3b` and `qwen2.5:3b`. Config: `OLLAMA_BASE_URL` (default `http://127.0.0.1:11434`), `OLLAMA_MODEL` (default `llama3.2:3b`).
- Pass mark: at least 17 of 20 correct and median 30 seconds or less.
- Question: non-empty, at most 500 characters. Model timeout: 120 s.
- Totals use `getMonthlyViewUseCase` with `filterBy: "transactionMonth"`, expenses only, refunds not subtracted.
- Questions and answers are in Portuguese. No database change, no chat history.
- Clean Architecture per `AGENTS.md`; cyclomatic complexity at most 10; do not raise `quality-baseline.json` thresholds.
- Branch `feat/chat-assistant` from `origin/develop`. Never commit on `develop`, `master` or `main`. Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- On Windows, `npm run agent:check` cannot finish: run `typecheck`, `test:quality`, `jest`, `next build`, `prisma validate` and `npx biome check src tests --line-ending=crlf` separately, and check ratchet metrics with `analyzeSources` from `scripts/quality/analyze.cjs`.

## Review Focus

1. A category or person that does not exist must say so, never total everything (Tasks 1 and 2).
2. A year with no month ("quanto gastei em 2025?") must be unsupported, not the current month (Task 2).
3. Late evening on the last day of a month in Brazil, on a UTC server, must still be that month (Task 4).
4. Ollama down or slow must show "unavailable", never R$ 0,00 (Tasks 2 and 4).
5. Two subcategories with the same name must stay distinguishable (Task 1).

---

### Task 1: Query type and domain rules

**Files:**
- Create: `src/domain/entities/ExpenseQuery.ts`, `src/domain/services/ExpenseQueryRules.ts`
- Test: `tests/domain/services/ExpenseQueryRules.test.ts`

**Interfaces — Produces:**

```ts
// entities/ExpenseQuery.ts
export const UNKNOWN = "unknown";
export type ExpenseQuery = {
  action: "total" | "unsupported";
  category: string | null; // label, UNKNOWN, or null = all
  month: number | null;    // 1-12
  year: number | null;
  relativeMonth: "current" | "previous" | null;
  person: string | null;   // name, UNKNOWN, or null = not named
};
export const UNSUPPORTED_QUERY: ExpenseQuery; // action "unsupported", everything else null

// services/ExpenseQueryRules.ts
type CategoryNode = { id: string; name: string; parentId: string | null };
export type ExpenseEntry = { date: Date | null; description: string; amount: number; personId: string };
export function categoryLabels(categories: CategoryNode[]): Map<string, string>; // label -> id
export function categoryWithDescendants(id: string, categories: CategoryNode[]): Set<string>;
export function resolveMonth(
  query: Pick<ExpenseQuery, "month" | "year" | "relativeMonth">,
  today: { year: number; month: number },
): { year: number; month: number };
export function summarizeExpenses(
  view: { transactions: TransactionRecord[]; installments: InstallmentRecord[] },
  categoryIds: Set<string> | null,
): { total: number; entries: ExpenseEntry[] };
```

- [ ] **Step 1:** `git switch -c feat/chat-assistant origin/develop`. The spec and this plan are untracked and come along; commit them as `docs: design and plan for the chat assistant`.
- [ ] **Step 2: Write the failing tests** with these cases:
  - `labels duplicate names as "Parent > Child"`: `Casa > Seguro` and `Carro > Seguro` give exactly those two labels; unique names stay bare.
  - `includes every level of subcategory`: parent, child and grandchild ids are all in the set.
  - `resolveMonth`, with today `{year: 2026, month: 1}`: `previous` → 2025-12; `current` → 2026-01; month 3, no year → 2025-03; month 1, no year → 2026-01; month 3, year 2026 → 2026-03; all null → 2026-01.
  - `sums only expenses`: an EXPENSE 10.10, an EXPENSE 0.20, an INCOME 500, an INVESTMENT 100 and an installment 30 give total `40.30` exactly, with 3 entries.
  - `filters by category set`: entries outside the set, including uncategorized ones, are left out.
  - `describes installments`: description `"Geladeira (2/12)"`, date = `purchaseDate`.
- [ ] **Step 3:** Run `npm test -- ExpenseQueryRules`. Expected: FAIL, module not found.
- [ ] **Step 4:** Implement. Sum in integer cents. Entries are sorted by date, newest first. `(n/total)` is added only when `numberOfInstallments > 1`.
- [ ] **Step 5:** Run the same command. Expected: PASS.
- [ ] **Step 6:** Commit `feat(chat): add expense query rules`.

### Task 2: Ollama question interpreter

**Files:**
- Create: `src/domain/repositories/IQuestionInterpreter.ts`, `src/infrastructure/llm/OllamaQuestionInterpreter.ts`
- Modify: `src/domain/errors/` (same file as `NotFoundError`)
- Test: `tests/infrastructure/llm/OllamaQuestionInterpreter.test.ts`

**Interfaces — Consumes:** `ExpenseQuery`, `UNKNOWN`, `UNSUPPORTED_QUERY`.
**Produces:**

```ts
export type InterpreterContext = { categories: string[]; people: string[] };
export interface IQuestionInterpreter {
  interpret(question: string, context: InterpreterContext): Promise<ExpenseQuery>;
}
export class AssistantUnavailableError extends Error {}
export class OllamaQuestionInterpreter implements IQuestionInterpreter {
  constructor(baseUrl: string, model: string, timeoutMs?: number); // default 120_000
}
```

- [ ] **Step 1: Write the failing tests** with `fetch` mocked:
  - `sends the names in the prompt and as schema enums`: URL `<base>/api/chat`; body has `stream: false`, `options.temperature: 0`, `keep_alive: "30m"`; `format.properties.category.enum` equals `[...categories, "unknown", null]`, likewise `person`; the system message contains every category and person name.
  - `returns the parsed query` for a valid response.
  - `returns UNSUPPORTED_QUERY` for: non-JSON content, month 13, a category not in the list, and `action: "total"` with a year but no month and no relativeMonth.
  - `normalizes unsupported`: `action: "unsupported"` with a month set returns `UNSUPPORTED_QUERY`.
  - `throws AssistantUnavailableError` when fetch rejects (including timeout) and when `response.ok` is false.
- [ ] **Step 2:** Run `npm test -- OllamaQuestionInterpreter`. Expected: FAIL.
- [ ] **Step 3:** Implement: validate with zod, abort with `AbortSignal.timeout(timeoutMs)`. The system prompt is in English, says the questions are Brazilian Portuguese, lists the allowed names, explains that `"unknown"` means a category or person was asked for but is not listed, and marks totals for a year, ranges, comparisons, incomes and description searches as `unsupported`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** In the spec's query shape, change `person` to `"one of the existing people, \"unknown\", or null"`. It needs the same guard as `category`.
- [ ] **Step 6:** Commit `feat(chat): interpret questions with Ollama`.

### Task 3: Evaluation script (stage 0)

**Files:**
- Create: `scripts/chat-eval/score.ts`, `scripts/chat-eval/run.ts`, `scripts/chat-eval/cases.json`
- Modify: `package.json` (`"chat:eval": "tsx scripts/chat-eval/run.ts"`, dev dependency `tsx`)
- Test: `tests/scripts/chatEvalScore.test.ts`

**Interfaces — Consumes:** `OllamaQuestionInterpreter`, `ExpenseQuery`.
**Produces:**

```ts
export type CaseResult = { question: string; expected: ExpenseQuery; actual: ExpenseQuery | null; ms: number };
export function summarize(results: CaseResult[]): {
  correct: number; total: number; medianMs: number; maxMs: number;
  passed: boolean; failures: CaseResult[];
};
```

`cases.json` shape: `{ "categories": string[], "people": string[], "cases": [{ "question", "expected" }] }`. No "today" field: the model returns relative months and code resolves them.

- [ ] **Step 1: Write the failing tests:** all six fields must match; `actual: null` is a failure; 17/20 with median 30_000 passes; 16/20 fails; median 30_001 fails; median of an even count is the mean of the two middle values.
- [ ] **Step 2:** Run `npm test -- chatEvalScore`. Expected: FAIL.
- [ ] **Step 3:** Implement `summarize`. `passed` is `correct / total >= 0.85 && medianMs <= 30_000`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Write `cases.json` with the 20 questions below. Categories: `Mercado, Restaurante, Delivery, Transporte, Combustível, Saúde, Farmácia, Lazer, Assinaturas, Educação, Contas, Vestuário`. People: `Felipe, Ana`. Ask the user to correct both lists and replace questions with their own first.

| Question | category | month / year / relative | person |
|---|---|---|---|
| Quanto gastei em mercado em março? | Mercado | 3 / – / – | – |
| Qual foi meu gasto com restaurante em janeiro de 2026? | Restaurante | 1 / 2026 / – | – |
| Quanto gastei este mês? | – | – / – / current | – |
| Quanto foi com transporte no mês passado? | Transporte | – / – / previous | – |
| Total de saúde em agosto | Saúde | 8 / – / – | – |
| Quanto a Ana gastou em lazer em outubro? | Lazer | 10 / – / – | Ana |
| Quanto o Felipe gastou mês passado? | – | – / – / previous | Felipe |
| quanto foi de gasolina em setembro | Combustível | 9 / – / – | – |
| Gastos com remédio em novembro | Farmácia | 11 / – / – | – |
| Quanto paguei de assinaturas em fevereiro de 2026? | Assinaturas | 2 / 2026 / – | – |
| Quanto gastei com roupas em dezembro? | Vestuário | 12 / – / – | – |
| Me diz o total de delivery este mês | Delivery | – / – / current | – |
| Quanto saiu de contas em abril? | Contas | 4 / – / – | – |
| Quanto gastei com pets em maio? | unknown | 5 / – / – | – |
| Quanto o João gastou em junho? | – | 6 / – / – | unknown |
| Quanto gastei em 2026? | unsupported | | |
| Quanto recebi de salário em março? | unsupported | | |
| Quanto gastei com Uber em julho? | unsupported | | |
| Compare março com abril | unsupported | | |
| Qual a previsão do tempo amanhã? | unsupported | | |

- [ ] **Step 6:** Implement `run.ts`: for each model (`--model` repeatable; default both), send one warm-up request and print its time, then run the cases one at a time and print correct count, median, maximum, PASS/FAIL and each failure with expected and actual. An interpreter error records `actual: null`.
- [ ] **Step 7:** `npm install --save-dev tsx`, then `npm run chat:eval -- --model llama3.2:3b` with no Ollama running. Expected: a clear "Ollama unreachable" message and exit code 1.
- [ ] **Step 8:** Commit `feat(chat): add model evaluation script`.

**GATE — stop here.** The user runs on the server (pushing the branch needs their approval first):

```bash
git clone --branch feat/chat-assistant <repo-url> ~/homeledger-eval && cd ~/homeledger-eval
ollama pull llama3.2:3b && ollama pull qwen2.5:3b
npm ci && npm run chat:eval
```

Record the results in the spec. Continue only if a model passes; otherwise decide together.

### Task 4: Answer use case and API route

**Files:**
- Create: `src/application/use-cases/AnswerExpenseQuestionUseCase.ts`, `src/app/api/chat/route.ts`
- Modify: `src/app/api/_lib/errorResponse.ts` (`AssistantUnavailableError` → 503)
- Test: `tests/application/use-cases/AnswerExpenseQuestionUseCase.test.ts`, `tests/app/api/chat/route.test.ts`

**Interfaces — Consumes:** Tasks 1 and 2, `getMonthlyViewUseCase`, `createRepositories()`.
**Produces:**

```ts
export type ExpenseAnswer =
  | { kind: "total"; total: number; entries: ExpenseEntry[]; categoryLabel: string | null;
      month: number; year: number; personName: string | null }
  | { kind: "unknown-category" } | { kind: "unknown-person" } | { kind: "unsupported" };

export async function answerExpenseQuestionUseCase(
  input: { question: string; selectedPersonId?: string; today: { year: number; month: number } },
  deps: { interpreter: IQuestionInterpreter; category: ICategoryRepository; person: IPersonRepository;
    transaction: ITransactionRepository; creditCardPurchase: ICreditCardPurchaseRepository;
    recurring: IRecurringTransactionRepository },
): Promise<ExpenseAnswer>;
```

- [ ] **Step 1: Write the failing use case tests** with fake repositories and a stub interpreter:
  - `matches the dashboard total`: one fixture with an expense, a recurring expense and an installment; the total equals `buildAnnualReport(...)` expenses for that month.
  - `includes subcategories of the asked category`.
  - `a named person overrides the selected one`; with none named, `selectedPersonId` applies.
  - `returns unknown-category / unknown-person / unsupported` without calling the transaction repository.
  - `returns total 0 with no entries` for an empty month.
  - `lets AssistantUnavailableError through`.
- [ ] **Step 2: Write the failing route tests:** empty, blank and 501-character questions → 400; unavailable interpreter → 503; success → 200 with the answer; with system time `2027-01-01T01:00:00Z` the use case receives `{year: 2026, month: 12}`; `global-person-id` cookie is passed as `selectedPersonId`.
- [ ] **Step 3:** Run `npm test -- AnswerExpenseQuestion api/chat`. Expected: FAIL.
- [ ] **Step 4:** Implement. `POST` body `{ question: string }`; `export const runtime = "nodejs"`. Compute today with `Intl.DateTimeFormat` in `America/Sao_Paulo`. Do not log question or answer.
- [ ] **Step 5:** Run the tests. Expected: PASS.
- [ ] **Step 6:** Commit `feat(chat): answer expense total questions`.

### Task 5: Chat page and documentation

**Files:**
- Create: `src/app/chat/page.tsx`, `src/components/chat/ChatPanel.tsx`, `src/components/chat/ChatAnswer.tsx`
- Modify: `src/components/layout/TopNav.tsx` (`{ href: "/chat", label: "Assistente", primary: false }`), `SPEC.md`, `CHANGELOG.md`, `docs/deployment.md`
- Test: `tests/components/chat/ChatPanel.test.tsx` (`@jest-environment jsdom`)

**Interfaces — Consumes:** `POST /api/chat` returning `ExpenseAnswer` (dates as ISO strings); `maskCurrency`, `usePrivacy`, `formatDatePtBR`; `PageHeader`.

- [ ] **Step 1: Write the failing tests:**
  - A total renders as `Mercado, março de 2026, todas as pessoas: R$ 1.234,56 (18 lançamentos)` followed by the entries. No category reads `Todas as categorias`; one entry reads `1 lançamento`.
  - With privacy on, the total and every entry show `R$ ••••••`.
  - While waiting, the button is disabled and `Pensando… pode levar alguns segundos` is shown.
  - `unsupported` shows `Ainda não sei responder isso. Tente: "Quanto gastei em mercado em março?"`.
  - `unknown-category` shows `Não encontrei essa categoria.`; `unknown-person` shows `Não encontrei essa pessoa.`
  - HTTP 503 or a network error shows `O assistente está indisponível no momento.`
- [ ] **Step 2:** Run `npm test -- ChatPanel`. Expected: FAIL.
- [ ] **Step 3:** Implement following `DESIGN.md`. One question box (`maxLength={500}`) and the current answer only.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Docs: `SPEC.md` gets a "Chat assistant" section with the spec's stage 1 rules; `CHANGELOG.md` an entry; `docs/deployment.md` the Ollama install, `ollama pull`, and the two env vars in `shared/.env`, keeping Ollama on `127.0.0.1`.
- [ ] **Step 6:** Run the checks listed in Global Constraints. Expected: all pass; report which ran.
- [ ] **Step 7:** Try it with `npm run dev` and a local Ollama: ask three questions and compare the totals with the dashboard. The database is shared with production; the chat only reads.
- [ ] **Step 8:** Commit `feat(chat): add assistant page`.
