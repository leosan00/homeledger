import type { ExpenseQuery } from "../entities/ExpenseQuery";

/** The only names a question may refer to. */
export type InterpreterContext = { categories: string[]; people: string[] };

export interface IQuestionInterpreter {
  /** Throws `AssistantUnavailableError` when the model cannot be asked. */
  interpret(question: string, context: InterpreterContext): Promise<ExpenseQuery>;
}
