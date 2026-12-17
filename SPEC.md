# Personal Finance System

This system helps a single household manage personal finances in a simple way.

There is no login or invitation. The household has a fixed set of people. Each financial record is linked to a person.

People in the household can register incomes, expenses, credit card purchases, installments, recurring transactions and categories.

The system must show a monthly financial view where the user can see all transactions that affect that month, including credit card installments.

# Business Rules

## Household

- There is one household. No workspaces, no login, no invitations.
- A household has one or more people (e.g. Felipe, Ana).
- People are managed directly — no accounts or passwords.

## People

- A person has a name.
- Every financial record belongs to a person.

## Transactions

- A transaction can be Income or Expense.
- A transaction belongs to one person.
- A transaction may belong to one category.
- A transaction has an amount, date, description and payment method.

## Payment Methods

Supported payment methods:
- Cash
- Debit Card
- Credit Card
- PIX
- Bank Transfer
- Boleto

## Credit Card Purchases

- A credit card purchase can be paid in one or more installments.
- The original purchase stores the total amount.
- Each installment affects a specific monthly view.
- The monthly view must show the installment amount, not the full purchase amount, unless it is a one-time purchase.

Example:
A purchase of R$ 1,200 in 12 installments creates 12 monthly installment records of R$ 100.

## Monthly View

- The monthly view shows all financial movements that affect that month.
- It includes:
  - normal expenses
  - incomes
  - recurring transactions
  - credit card installments due in that month
- It should not duplicate the same purchase in multiple views incorrectly.

## Recurring Transactions

- A recurring transaction defines a rule.
- Monthly occurrences can be generated or calculated from the rule.
- Recurring transactions may have an end date or be indefinite.

## Chat assistant

The "Assistente" page answers questions, in Portuguese, about how much was spent in a month or a range of months.

- The total is the same as the dashboard's: expense transactions, recurring occurrences and card
  installments by the month of the transaction. Incomes and investments are excluded, and card
  refunds are not subtracted.
- A category includes its subcategories. No category means all expenses.
- No month means the current month in `America/Sao_Paulo`. A month without a year is its most recent
  occurrence that is not in the future.
- Ranges: "últimos N meses" is the N complete months before the current one (up to 24); "de X a Y"
  and "entre X e Y" include both; "desde X" runs through the current month; a year, or "este ano",
  runs from January through the current month, and a past year is whole. Months still to come are
  left out, and a range over 36 months is refused. Each month is shown with its subtotal.
- A question with only asking words and a range is a total of all expenses, even if the model
  refuses it.
- A person named in the question overrides the one selected in the top bar.
- A category or person that does not exist is reported, never replaced by a total of everything.
- A total is given only when every word of the question is accounted for. Otherwise the question is
  refused: a leftover word may narrow or change what was asked.
- A category name shared by two categories is refused until it is decided whether to add them up.
- Comparisons, averages, days, "até", incomes and shops are not answered by this total.
- A local model (Ollama) only interprets the question. It never calculates and never writes data.
- Each question is independent and nothing about it is stored.

### Search by description

A second choice on the same page finds expenses by the words of their description.

- It covers expense transactions, card purchases, card refunds and recurring expenses, of all
  months and people. A month, year or person written in the search narrows it. A month without a
  year is its latest occurrence that is not in the future. The person selected in the top bar is
  not used.
- A range or more than one month or year is refused, never searched in part.
- With a person named, a row that only mentions them, paid by someone else, is listed unticked.
- Accents, capitals, plurals and filler words are ignored. Rows with every word are ticked; rows
  with only some are listed unticked. The total adds the ticked rows.
- A card purchase counts once at its full value, not by installment, so it differs from the
  dashboard. When a person is named, it shows that person's share.
- A refund is negative. A recurring expense is listed apart and left out of the total.
- "Marcar com o assistente" repeats a search letting a local chat model (`qwen2.5:3b`, asked about
  one description at a time) choose the ticked rows, among the word matches and the 20 closest descriptions (at most 40). It receives the searched
  text, descriptions and categories, never amounts, dates or people. If it is unavailable or picks
  nothing, the ticks stay. Code still does the sum.
- A local embedding model also lists, unticked, the 5 descriptions closest in meaning among those
  without any searched word. It never changes a total by itself, and without it word search works
  as before. Its vectors are kept in the server's memory only.
