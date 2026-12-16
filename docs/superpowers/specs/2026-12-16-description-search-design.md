# Chat stage 2: find expenses by description

Status: approved on 2026-12-16. Stage 1 is in [the chat assistant design](2026-12-16-chat-assistant-design.md).

## Intent

People file the same expense under different categories, and remember what they bought, not where
it was filed. The chat must find it by description.

The main goal is learning **when** each technique is worth it: code, word search, embeddings and
(later) RAG. Each step is measured against the one before on the same searches.

## Approaches

| Approach | Trade-off |
|---|---|
| A. Word search | Exact and cheap. Misses other words for the same thing. |
| B. Embedding search | Finds by meaning. Needs a model and a migration, ranks without a cut-off. |
| **C. A, then B on top (chosen)** | Costs both, but shows what embeddings add. |

## Step 1: word search

No model and no schema change.

- The Assistente page gets a choice: **total by category** (today's chat) or **search by
  description**. An explicit choice, so nothing guesses what the question means.
- Matching ignores accents, capitals, plurals and filler words ("quanto foi o...").
- A row matching every word is ticked. A row matching only some is listed unticked, below.
- All months and all people, unless a person, a month or a year is named. A range or several
  periods are refused (added after review).
- With a person named, rows that mention them but were paid by another are listed unticked (added
  after review).
- Each row shows description, person, category, month and value.
- The total adds the ticked rows and changes as they are ticked or unticked.
- The privacy mask applies to values.

What counts, and for how much:

| Record | Value shown |
|---|---|
| Expense transaction | Its amount |
| Card purchase | The full purchase value once, with "10x" when in installments |
| Card refund | A negative row |
| Recurring expense | Listed apart with its monthly value, not added to the total |

Income and investments are not searched.

## The comparison set

About 15 real searches, each with the rows that should be found. The file holds private data, so it
stays on this computer and is ignored by Git; a sample file is committed. `npm run search:eval`
reports, per method, rows found, rows missed and unrelated rows.

## Step 2: meaning search

Designed in detail after step 1 has been measured. Fixed now:

- A multilingual embedding model in Ollama (`bge-m3` is the candidate), if it fits in 8 GB next to
  the chat model.
- Results go in a separate, unticked "maybe also related" list. Word matches stay as they are.
- If stored in the database (`pgvector`), the migration is additive and approved first, because
  development and production share one database.

It is kept only if it finds rows that word search misses without burying them in unrelated ones.

Built on 2026-12-16, after an experiment with made-up descriptions (no real search set existed yet):

- Texts are embedded as "despesa: X" and "despesa com X". This found 14 of 16 expected rows in the
  top 5, against 11 for the bare text.
- Scores of right and wrong rows overlap, so there is no threshold: the 5 closest descriptions are
  listed, unticked.
- Vectors are cached in the server's memory, not stored. No migration. `pgvector` waits until the
  feature has proved useful or the first search after a restart is too slow.
- Without the model, word search works as before.

## Not included

Written answers from the rows (stage 3, which makes it RAG), follow-up questions, ranges such as
"last 3 months", and editing or recategorising from the results.
