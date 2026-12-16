# Chat assistant over expenses: design

Status: awaiting approval (2026-12-16)

## Intent

Ask HomeLedger questions in a chat ("how much did I spend on food in March?", "what did I spend on
delivery apps?"), and learn how LLMs and RAG work by building it.

Learning is a goal in itself: prefer code we write and understand over frameworks that hide the
steps.

## Goals

- Answer questions about expenses by month and category, with numbers that match the dashboard.
- Later, find expenses by what their description means, not only by category.
- Run the models locally with Ollama.
- Measure the model's accuracy and speed, and decide with those numbers.

## Non-goals

- Training or fine-tuning a model.
- Cloud LLM APIs (revisit only if the measurements in stage 0 fail).
- Creating or editing records from the chat. The chat only reads.
- Investment or financial advice.

## Anti-goals

- A confident answer with a wrong number.
- A model writing SQL or doing arithmetic.
- Financial data leaving the user's machines beyond where it already lives (the database).

## Constraints

- The server is a Linux machine with 8 GB RAM and no GPU, so assume a model of about 3B
  parameters.
- The database is Neon Postgres, shared with local development.
- The app has no authentication. Ollama stays bound to `127.0.0.1`.
- Clean Architecture and the quality ratchet in `AGENTS.md` apply.

## Approaches

| Approach | Trade-off | Decision |
|---|---|---|
| **A. Model only interprets the question.** It returns structured JSON; code computes and replies from a template. | One model call, exact numbers, easy to test. Only handles question types we build. | **Chosen first** |
| **B. Tool calling.** The model picks functions, reads results and writes the answer. | Handles follow-ups and combined questions. Several slow calls; a small model may pick wrong or misquote. | Stage 4, compared against A |
| **C. Model writes SQL.** | Unreliable on small models and bypasses installment and recurring rules. | Rejected |

## Stages

Each stage works on its own. This document specifies stages 0 and 1. Stages 2 to 4 get their own
design once the earlier results are known.

| Stage | Delivers | You learn |
|---|---|---|
| 0 | A script that measures models on real questions | Prompting, structured output, evaluation |
| 1 | Chat answering totals by month and category | Putting an LLM inside an application |
| 2 | Search by description (`pgvector`) | Embeddings and retrieval |
| 3 | Answers written from the retrieved expenses | RAG |
| 4 | Tool calling over the same functions | Agent loops |

## Stage 0: measure

**Test set.** A committed JSON file of about 20 questions, each with the expected JSON, plus the
category names and the "today" date they assume. No amounts or real records. The user supplies or
corrects the questions.

**Script.** Sends each question to Ollama and reports, per model: correct answers (every field must
match, with "no month" equal to "current month"), the failures with expected and actual output, and median and slowest time. It runs one
warm-up request first and reports that time separately. It runs on the server, where the speed
matters.

**Models.** `llama3.2:3b` (the app's current default) and `qwen2.5:3b`.

**Pass mark.** At least 17 of 20 correct and a median of 30 seconds or less. If neither model
passes, stop and decide together: change the prompt, try another model, or reconsider a cloud API.

## Stage 1: totals chat

### Flow

1. The user types a question on a new `/chat` page.
2. `POST /api/chat` validates it (non-empty, at most 500 characters).
3. Code reads the month from the question; the model returns the action, category and person, using
   Ollama's `format` option with a JSON schema.
4. Code validates the query, computes the total and returns the answer and the interpretation.
5. The page shows both, for example: "Alimentação, março de 2026, todas as pessoas: R$ 1.234,56
   (18 lançamentos)", followed by the list of those entries.

### Query shape

```json
{
  "action": "total | unsupported",
  "category": "one of the existing category names, \"unknown\", or null",
  "month": "1-12 or null",
  "year": "number or null",
  "relativeMonth": "current | previous | null",
  "person": "one of the existing people, \"unknown\", or null"
}
```

`category` and `person` are restricted to the existing names through the schema, so the model cannot
invent one. Identical category names under different parents are offered as `Parent > Child`.

**Changed 2026-12-16, after the first measurement.** Small models added "current month" to questions
that named a month, and people nobody mentioned. The model now returns only `action`, `category` and
`person`. `month`, `year` and `relativeMonth` are read from the question by code, a listed person
counts only when the question names them, and periods other than one month are refused by code. Ten
extra questions are reported apart from the 20; later prompt changes were informed by both sets.

A category the question names is chosen by code. After review, code also gives a total only when it
accounts for every word of the question, and refuses a name shared by two categories.

### Rules

- **Same total as the dashboard.** Expense transactions, recurring occurrences and card
  installments, using the `transactionMonth` rule. Reuse `getMonthlyViewUseCase` with
  `filterBy: "transactionMonth"`. Incomes and investments are excluded.
- **Card refunds are not subtracted**, because the dashboard does not subtract them either.
- A parent category includes all its subcategories.
- No category means all expenses.
- A category that was asked for but matches none is `unknown`, not null: the answer says there is no
  such category instead of totalling everything.
- Only a single month is supported. Year totals, ranges, comparisons and searches by description are
  `unsupported` in this stage.
- No month means the current month. A month without a year means its most recent occurrence that is
  not in the future. Code reads and resolves dates, not the model.
- A named person overrides the person selected in the top bar; otherwise the selection applies.
- Questions outside this scope return `unsupported`, and the page shows examples that work.
- No results is stated plainly as R$ 0,00 with the interpretation.

### Parts

| Layer | Part |
|---|---|
| `domain` | Query type, interpreter contract, date resolution and total calculation (pure) |
| `application` | `AnswerExpenseQuestionUseCase` |
| `infrastructure` | `OllamaQuestionInterpreter`, shared with the stage 0 script |
| `app` / `components` | `/api/chat` route, `/chat` page, navigation entry |

Configuration uses the existing `OLLAMA_BASE_URL` and `OLLAMA_MODEL`. The page respects the privacy
mode that hides amounts. No database change. No chat history is stored, and each question is
independent.

### Errors

- Ollama unreachable or timed out (120 s): say the assistant is unavailable. Never guess.
- Invalid model output: treat as `unsupported`.
- While waiting: show a progress state and block a second submission.

### Testing

Test-first for date resolution, category roll-up and totals, including one test that compares the
chat total with the dashboard's for the same data. The interpreter is tested with a stubbed HTTP
response. Real model quality is covered by the stage 0 script, not by CI.

`SPEC.md`, `CHANGELOG.md` and `docs/deployment.md` (installing Ollama) are updated with stage 1.

## Notes for stage 2

Neon supports `pgvector`. `docker-compose.yml` would need a Postgres image that includes it. A
multilingual embedding model such as `bge-m3` is the candidate, subject to fitting in 8 GB
alongside the chat model.

## Left to the builder

Page layout (following `DESIGN.md`), prompt wording, and script location and output format.

## Decisions made without asking

1. Questions and answers are in Portuguese, like the app.
2. Totals follow the dashboard, including ignoring card refunds.
3. The pass mark: 17 of 20, median 30 seconds.
4. The two models to compare.
5. The answer lists the entries behind the total.
6. No chat history and no follow-up questions until stage 4.

## Added later: ranges (approved 2026-12-16)

Totals also cover a range of months, read by code. The counting rules are in `SPEC.md`, under "Chat
assistant". This replaces the one-month limit above. Comparisons, averages and days are still refused.
