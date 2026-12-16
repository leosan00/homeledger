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
  resolveMonth,
  summarizeExpenses,
} from "../../domain/services/ExpenseQueryRules";
import { getMonthlyViewUseCase } from "./GetMonthlyViewUseCase";

export type ExpenseAnswer =
  | {
      kind: "total";
      total: number;
      entries: ExpenseEntry[];
      categoryLabel: string | null;
      month: number;
      year: number;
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

  const { year, month } = resolveMonth(query, input.today);
  const person = pickPerson(people, query.person, input.selectedPersonId);
  const view = await getMonthlyViewUseCase(
    { year, month, personId: person?.id, filterBy: "transactionMonth" },
    deps.transaction,
    deps.creditCardPurchase,
    deps.recurring,
  );
  const categoryId = query.category ? labels.get(query.category) : undefined;
  const ids = categoryId ? categoryWithDescendants(categoryId, categories) : null;

  return {
    kind: "total",
    ...summarizeExpenses(view, ids),
    categoryLabel: query.category,
    month,
    year,
    personName: person?.name ?? null,
  };
}
