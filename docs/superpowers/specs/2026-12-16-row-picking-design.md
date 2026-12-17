# Assistant picks the search rows (stage 3)

Status: awaiting approval.

## Why

The description search often lists the right rows but leaves them unticked: "video game" lists
expenses called "Jogos" and ticks none, because they share no word. The goal is also to learn when a
model reading retrieved data is worth its cost.

## Approaches

| | What the model does | Trade-off |
|---|---|---|
| A. Written summary | Writes sentences about the rows | Textbook RAG; code could write much the same |
| **B. Pick the rows (chosen)** | Says which rows answer the search | Useful and measurable; no prose |
| C. Free questions | Answers anything from the rows | Needs tool calling; hard to check |

## How it works

1. The search works as today and needs no chat model.
2. A new button, "Marcar com o assistente", repeats the search asking for the model's help.
3. **Retrieve:** word matches, plus the 20 descriptions closest in meaning (today: 5). The wider net
   matters because the model cannot pick what it was not given.
4. **Augment:** the model gets the search text and a numbered list of distinct descriptions with
   their categories. At most 40. No amounts, dates or people: code already filters those.
5. **Generate:** it returns `{"matches": [1, 4]}`, a shape forced by a JSON schema.
6. Code ticks exactly the rows with those descriptions, unticks the other judged rows, and sums. The
   page shows the usual rows plus any extra ones the model picked. The user can still change ticks.

## Rules

- The model never sees or produces a value of money.
- Numbers that are not in the list are ignored.
- If the model is unavailable, replies badly or picks nothing, today's ticks stay and the page says
  so.
- Rows beyond the 40 keep today's ticks.
- Recurring rules stay outside the sum and are not judged.
- Same local chat model as the totals (`llama3.2:3b` by default). No database change, no writes, no
  new dependency.

## How we judge it

`npm run search:eval` gains a third method, "with the assistant", next to "words only" and "words
and meaning". It needs about 10 searches of yours with the descriptions you expect, kept in the
gitignored `scripts/search-eval/cases.json`.

It is worth keeping if it ticks more of the expected rows than today without ticking more wrong
ones. We also record how long it takes. If it fails, the button is not merged, and the result is
written down.

## Not included

Written answers, free questions, tool calling, learning from the user's corrections.

## Left to the builder

File layout inside the existing layers, prompt wording and button placement (following
`DESIGN.md`).

## First result: not good enough to merge

One real search with 25 candidate descriptions, `llama3.2:3b` and `qwen2.5:3b`:

- The same search ticked nothing on one run and all 31 rows on later runs.
- Removing the categories from the prompt changed the answer from nearly everything to nothing.
- Batches of 8 and one item at a time were also tried. No setting was both complete and clean.

This is one search, judged by a rough rule, so it does not yet meet or definitively fail the test
above. The branch stays unmerged until it is measured on about 10 searches.

## Comparison on 5 real searches

A description counts as right when it contains an expected text. Two runs. To pass, a setting must
tick more than 2 right descriptions without ticking more than 8 wrong ones.

| Model, items per call, categories | Right ticked | Wrong ticked |
|---|---|---|
| Without the button | 2 | 8 |
| `llama3.2:3b`, up to 40, with (as built) | 11, then 2 | 16, then 8 |
| `llama3.2:3b`, 1 | 20 to 21 | 53 to 54 |
| `qwen2.5:3b`, 8 | 14 | 15 to 16 |
| `qwen2.5:3b`, 1, with | 11 to 12 | 7 |

Only the last one passes, by a small margin, chosen among 12 settings on 5 searches, and it did not
improve the search that motivated the feature. It takes about 4 s on the development PC. The server
is not measured.

## Change (approved 2026-12-17)

The button uses `qwen2.5:3b` (`OLLAMA_PICK_MODEL`), one description per call, up to 40 calls. This
replaces "same local chat model" and the single numbered list above. It is on trial and not merged.
