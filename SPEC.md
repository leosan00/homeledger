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

The "Assistente" page answers questions, in Portuguese, about how much was spent in one month.

- The total is the same as the dashboard's: expense transactions, recurring occurrences and card
  installments by the month of the transaction. Incomes and investments are excluded, and card
  refunds are not subtracted.
- A category includes its subcategories. No category means all expenses.
- No month means the current month in `America/Sao_Paulo`. A month without a year is its most recent
  occurrence that is not in the future.
- A person named in the question overrides the one selected in the top bar.
- A category or person that does not exist is reported, never replaced by a total of everything.
- A total is given only when every word of the question is accounted for. Otherwise the question is
  refused: a leftover word may narrow or change what was asked.
- A category name shared by two categories is refused until it is decided whether to add them up.
- Year totals, ranges, comparisons, incomes and searches by shop or description are not answered.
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
- A local embedding model also lists, unticked, the 5 descriptions closest in meaning among those
  without any searched word. It never changes a total by itself, and without it word search works
  as before. Its vectors are kept in the server's memory only.
