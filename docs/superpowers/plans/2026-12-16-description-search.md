# Description Search (stage 2, step 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Find expenses by the words of their description, across all months and people, and measure what this misses.

**Architecture:** Pure matching rules in `domain`, one use case that reads the four record types, one route, and a second mode on the Assistente page. No model and no schema change.

**Tech Stack:** Next.js 14, TypeScript, Prisma, Jest, `tsx` for the script.

**Spec:** `docs/superpowers/specs/2026-12-16-description-search-design.md`

## Global Constraints

- Branch `feat/chat-description-search`. Never commit on `develop`, `master` or `main`. Do not push.
- Test first: each behaviour has a test seen failing.
- No migration, no new dependency, no model call, no write to the database.
- Expenses only: no income, no investments. Money is added in cents.
- UI copy is Portuguese. Values respect the privacy mask.
- Real descriptions, names and categories are never committed: the fork is public.
- TypeScript target: `Array.from` for Set and Map, no regex `u` flag.

## Review Focus

1. A query of filler words only ("quanto foi?") returns nothing, not every expense. (Task 1)
2. Plurals both ways: "passagem" finds "Passagens", "avião" finds "aviões". (Task 1)
3. A purchase split between two people: full value without a person, that person's share with one. (Task 1)
4. Words that stage 1 treats as dates are searchable: "presente de natal", "almoço sexta". (Task 1)
5. A new search drops the ticks of the previous one. (Task 4)

---

### Task 1: Matching rules

**Files:** Create `src/domain/services/ExpenseSearch.ts`, `tests/domain/services/ExpenseSearch.test.ts`

**Interfaces (produces):**

```ts
type Search = { words: string[]; person: string | null; month: number | null; year: number | null };
type SearchRecord = {
  kind: "expense" | "purchase" | "refund" | "recurring";
  description: string;
  date: Date;                       // recurring: startDate
  endDate?: Date | null;            // recurring only
  categoryId: string | null;
  shares: { personId: string; amount: number }[];  // one, or one per person of a split purchase
  installments?: number;
};
type SearchRow = {
  description: string; date: Date; endDate: Date | null; categoryId: string | null;
  personIds: string[]; amount: number; installments: number; matchesAll: boolean;
};
function readSearch(query: string, people: string[], today: { year: number; month: number }): Search;
function searchExpenses(records: SearchRecord[], search: Search, personId: string | null):
  { rows: SearchRow[]; recurring: SearchRow[] };
```

- [ ] **Step 1: Failing tests.** `readSearch`: words come from `unexplainedWords(query, people)`, reduced to singular and without repeats; "quanto foi a passagem do cruzeiro em março de 2026?" gives `words: ["passagem","cruzeiro"], month: 3, year: 2026`; "mês passado" in January 2027 gives `month: 12, year: 2026`; "em 2026" gives `year: 2026` and no word; a stored person name sets `person` and is not a word; "presente de natal" keeps `["presente","natal"]`.
  `searchExpenses`: no words gives `{rows: [], recurring: []}`; accents and capitals are ignored; both plural cases of Review Focus 2; `matchesAll` rows come first, then newest first; a row matching no word is left out; month and year filter by the UTC date, and a recurring rule passes when active in that month; a refund has a negative amount; recurring matches are only in `recurring`; Review Focus 3.
- [ ] **Step 2:** `npx jest ExpenseSearch` fails: module not found.
- [ ] **Step 3: Implement.** Split description and query on non-alphanumerics after `normalizeText`; singular: `ns`→`m`, `oes`→`ao`, else drop a final `s` from words longer than 3.
- [ ] **Step 4:** `npx jest ExpenseSearch` passes.
- [ ] **Step 5:** Commit `feat(chat): match expenses by description words`.

### Task 2: Use case, repositories and route

**Files:** Create `src/application/use-cases/SearchExpensesUseCase.ts`, `src/app/api/chat/search/route.ts`, their tests. Modify `ITransactionRepository`, `ICreditCardRefundRepository`, their Prisma classes, and the mock classes in `tests/domain/repositories/`.

**Interfaces:**
- Consumes: Task 1; `categoryLabels`; `findAllPurchasesWithInstallments()`; `recurring.findAll()`.
- Produces: `ITransactionRepository.findAllExpenses(): Promise<TransactionRecord[]>`; `ICreditCardRefundRepository.findAll(): Promise<CreditCardRefundRecord[]>`;

```ts
type Row = Omit<SearchRow, "personIds" | "categoryId"> & { personName: string; categoryLabel: string | null };
type SearchAnswer = { words: string[]; personName: string | null; month: number | null; year: number | null;
  rows: Row[]; recurring: Row[] };
function searchExpensesUseCase(input: { query: string; today: { year: number; month: number } }, deps): Promise<SearchAnswer>;
```

- [ ] **Step 1: Failing tests.** A purchase of 4000 in 10 installments appears once with `amount: 4000, installments: 10`; a split purchase's shares are its installments summed per person; a recurring `INCOME` rule is ignored; two people read "Ana, Leo"; the selected person of the top bar is not used. Route: 400 for an empty or over-500 query; 200 passes the answer through. Prisma: `findAllExpenses` filters `type: "EXPENSE"`.
- [ ] **Step 2:** `npx jest SearchExpenses api/chat` fails.
- [ ] **Step 3: Implement.** Move `todayInBrazil` from `api/chat/route.ts` to `api/_lib/today.ts` and use it in both routes.
- [ ] **Step 4:** `npx jest` passes and `npx tsc --noEmit` is clean.
- [ ] **Step 5:** Commit `feat(chat): search expenses across all months`.

### Task 3: Comparison script

**Files:** Create `scripts/search-eval/{run.ts,score.ts,cases.example.json}`, `tests/scripts/searchEvalScore.test.ts`. Modify `package.json` (`"search:eval": "tsx scripts/search-eval/run.ts"`), `.gitignore` (`/scripts/search-eval/cases.json`).

**Interfaces:** `type Case = { query: string; expected: string[] }` (descriptions);
`scoreSearch(expected: string[], ticked: string[], unticked: string[]): { found: number; foundUnticked: number; missed: string[]; unrelated: string[] }`, comparing with `normalizeText`.

- [ ] **Step 1: Failing test:** an expected row ticked counts in `found`, unticked in `foundUnticked`, absent in `missed`; a ticked row not expected is in `unrelated`.
- [ ] **Step 2:** `npx jest searchEval` fails.
- [ ] **Step 3: Implement.** `run.ts` calls the use case with the real repositories (read-only) and prints totals per method, so step 2 can add a second method.
- [ ] **Step 4:** Test passes; `npm run search:eval` with the sample file copied to `cases.json` prints a report.
- [ ] **Step 5:** Commit `test(chat): add search comparison script`.

### Task 4: Page

**Files:** Create `src/components/chat/SearchResults.tsx`, `tests/components/chat/SearchResults.test.tsx`. Modify `ChatPanel.tsx` and its test, `src/app/chat/page.tsx`, `SPEC.md`, `CHANGELOG.md`.

**Interfaces:** consumes `SearchAnswer`; `SearchResults({ answer }: { answer: SearchAnswer })`.

- [ ] **Step 1: Failing tests.** A choice "Total por categoria" (default) or "Buscar pela descrição" decides the endpoint; `matchesAll` rows start ticked and others do not; unticking changes the total; recurring rows are under "Recorrentes (fora da soma)" with "por mês"; no rows shows "Nenhuma despesa encontrada."; no words shows "Escreva o que você comprou."; the header names the person and month applied; privacy mode hides values; Review Focus 5.
- [ ] **Step 2:** `npx jest components/chat` fails.
- [ ] **Step 3: Implement.** Read `PRODUCT.md` and `DESIGN.md` first. Use `Checkbox` from `components/ui` if present, else a native checkbox with a label. Key `SearchResults` per answer so ticks reset.
- [ ] **Step 4:** `npm run agent:check`, the gate in `AGENTS.md`. Its quality ratchet cannot run on Windows:
  if it still fails there, run `npx jest`, `npx tsc --noEmit`, `npx biome check src tests`,
  `npm run test:quality`, `npm run build`, `npx prisma validate` and `npm run pr:review`, and report the
  gate as not passed. CI on Linux is the authoritative run. Still compare coverage, file size and
  function size with `quality-baseline.json`, and give each new domain file a mirrored test.
- [ ] **Step 5:** Run the app, try one search, then commit `feat(chat): add search by description to the assistant`.
