import { UNKNOWN } from "../../domain/entities/ExpenseQuery";
import type { ICategoryRepository } from "../../domain/repositories/ICategoryRepository";
import type { ICreditCardPurchaseRepository } from "../../domain/repositories/ICreditCardPurchaseRepository";
import type { IPersonRepository, PersonRecord } from "../../domain/repositories/IPersonRepository";
import type { IQuestionInterpreter } from "../../domain/repositories/IQuestionInterpreter";
import type { IRecurringTransactionRepository } from "../../domain/repositories/IRecurringTransactionRepository";
import type { ITransactionRepository } from "../../domain/repositories/ITransactionRepository";
import {
  categoryLabels,
  categoryWithDescendants,
  type ExpenseEntry,
  resolveMonths,
  summarizeExpenses,
} from "../../domain/services/ExpenseQueryRules";
import { getMonthlyViewUseCase } from "./GetMonthlyViewUseCase";

export type ExpenseAnswer =
  | {
      kind: "total";
      total: number;
      entries: ExpenseEntry[];
      categoryLabel: string | null;
      months: { year: number; month: number; total: number }[];
      personName: string | null;
    }
  | { kind: "unknown-category" }
  | { kind: "unknown-person" }
  | { kind: "unsupported" };

type Input = {
  question: string;
  selectedPersonId?: string;
  today: { year: number; month: number };
};

type Deps = {
  interpreter: IQuestionInterpreter;
  category: ICategoryRepository;
  person: IPersonRepository;
  transaction: ITransactionRepository;
  creditCardPurchase: ICreditCardPurchaseRepository;
  recurring: IRecurringTransactionRepository;
};

/** A named person wins over the one selected in the top bar. */
function pickPerson(people: PersonRecord[], named: string | null, selectedId?: string) {
  return people.find((p) => (named ? p.name === named : p.id === selectedId));
}

const toCents = (value: number) => Math.round(value * 100);
const time = (entry: ExpenseEntry) => (entry.date ? new Date(entry.date).getTime() : 0);

/** Each month is read as the dashboard reads it, then the months are added up. */
async function summarizeMonths(
  months: { year: number; month: number }[],
  personId: string | undefined,
  categoryIds: Set<string> | null,
  deps: Deps,
) {
  const summaries = await Promise.all(
    months.map(async ({ year, month }) => {
      const view = await getMonthlyViewUseCase(
        { year, month, personId, filterBy: "transactionMonth" },
        deps.transaction,
        deps.creditCardPurchase,
        deps.recurring,
      );
      return { year, month, ...summarizeExpenses(view, categoryIds) };
    }),
  );

  return {
    total: summaries.reduce((sum, s) => sum + toCents(s.total), 0) / 100,
    months: summaries.map(({ year, month, total }) => ({ year, month, total })),
    entries: summaries.flatMap((s) => s.entries).sort((a, b) => time(b) - time(a)),
  };
}

export async function answerExpenseQuestionUseCase(
  input: Input,
  deps: Deps,
): Promise<ExpenseAnswer> {
  const [categories, people] = await Promise.all([deps.category.findAll(), deps.person.findAll()]);
  const labels = categoryLabels(categories);
  const query = await deps.interpreter.interpret(input.question, {
    categories: Array.from(labels.keys()),
    people: people.map((p) => p.name),
  });

  if (query.action === "unsupported") return { kind: "unsupported" };
  if (query.category === UNKNOWN) return { kind: "unknown-category" };
  if (query.person === UNKNOWN) return { kind: "unknown-person" };

  const months = resolveMonths(query, input.today);
  if (months.length === 0) return { kind: "unsupported" };

  const person = pickPerson(people, query.person, input.selectedPersonId);
  const categoryId = query.category ? labels.get(query.category) : undefined;
  const ids = categoryId ? categoryWithDescendants(categoryId, categories) : null;

  return {
    kind: "total",
    ...(await summarizeMonths(months, person?.id, ids, deps)),
    categoryLabel: query.category,
    personName: person?.name ?? null,
  };
}
