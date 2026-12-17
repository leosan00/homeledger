# Assistant picks the search rows: implementation plan

**Goal:** a button in the description search that lets the local model choose which rows are ticked.

**Spec:** `docs/superpowers/specs/2026-12-16-row-picking-design.md`

**Constraints:** tests first; no schema change, writes or new dependency; no money, dates or people
sent to the model; UI text in Portuguese.

## Task 1: picking logic and model adapter

- `src/domain/repositories/IDescriptionPicker.ts`:
  `pick(search: string, items: PickItem[]): Promise<number[]>` (positions in `items`), with
  `PickItem = { description: string; category: string | null }`.
- `src/domain/services/RowPicking.ts`:
  - `candidateKeys(rows: SearchRow[], rank: string[]): string[]`: distinct description and category,
    word matches first, then by `rank`, at most 40.
  - `rowKey(row): string`
  - `applyPicks(rows, judged: Set<string>, picked: Set<string>): SearchRow[]`
- `src/infrastructure/llm/OllamaDescriptionPicker.ts`: JSON-schema reply `{"matches": [1]}`,
  temperature 0. Unknown numbers and unreadable replies give `[]`; HTTP or network failure throws
  `AssistantUnavailableError`.

## Task 2: use case, route and button

- `searchExpensesUseCase` takes `pick?: boolean` and a `picker` dependency. Answer gains
  `assistant: null | "picked" | "nothing" | "unavailable"`. With `pick`, meaning retrieval takes 20
  descriptions; extras beyond the usual 5 are shown only when picked.
- `POST /api/chat/search` accepts `pick`.
- `ChatPanel` offers "Marcar com o assistente" for the query already answered; `SearchResults` says
  what the assistant did.

## Task 3: measurement and documents

- `scripts/search-eval/run.ts`: third method "with the assistant", with its slowest time.
- `SPEC.md`, `CHANGELOG.md`.

## Review focus

- A match the model rejects is unticked but still listed.
- No embedder: the model still judges the word matches.
- Empty search or unclear period: the model is not called.
- Pressing the button after editing the input repeats the answered search, not the edited text.
- Refunds with a picked description still subtract.
