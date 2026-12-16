import { answerExpenseQuestionUseCase } from "../../../src/application/use-cases/AnswerExpenseQuestionUseCase";
import {
  type ExpenseQuery,
  UNKNOWN,
  UNSUPPORTED_QUERY,
} from "../../../src/domain/entities/ExpenseQuery";
import { AssistantUnavailableError } from "../../../src/domain/errors";
import { buildAnnualReport } from "../../../src/domain/services/AnnualReport";

const at = new Date("2026-03-05T00:00:00Z");
const transaction = (over: object = {}) => ({
  id: "t",
  personId: "p1",
  type: "EXPENSE" as const,
  amount: 10,
  date: at,
  description: "Feira",
  paymentMethod: "PIX" as const,
  source: null,
  categoryId: "feira",
  createdAt: at,
  updatedAt: at,
  ...over,
});
const installment = {
  id: "i",
  creditCardPurchaseId: "c",
  personId: "p2",
  installmentNumber: 1,
  numberOfInstallments: 3,
  amount: 30,
  dueYear: 2026,
  dueMonth: 4,
  transactionYear: 2026,
  transactionMonth: 3,
  isPaid: false,
  categoryId: "lazer",
  purchaseDescription: "Bola",
  purchaseDate: at,
};
const rule = {
  id: "r",
  personId: "p1",
  type: "EXPENSE" as const,
  amount: 5.5,
  description: "Assinatura",
  paymentMethod: "PIX" as const,
  categoryId: null,
  frequency: "MONTHLY" as const,
  startDate: new Date("2026-01-01T00:00:00Z"),
  endDate: null,
  createdAt: at,
  updatedAt: at,
};

const query: ExpenseQuery = {
  action: "total",
  category: null,
  month: 3,
  year: null,
  relativeMonth: null,
  person: null,
};

const data = { transactions: [transaction()], installments: [installment], rules: [rule] };

function deps(answer: ExpenseQuery = query, source = data) {
  const byPerson = <T extends { personId: string }>(items: T[], id: string) =>
    items.filter((i) => i.personId === id);
  const transactionRepo = {
    findByMonth: jest.fn(async () => source.transactions),
    findByPersonAndMonth: jest.fn(async (id: string) => byPerson(source.transactions, id)),
  };
  return {
    interpreter: { interpret: jest.fn(async () => answer) },
    category: {
      findAll: jest.fn(async () => [
        { id: "mercado", name: "Mercado", parentId: null },
        { id: "feira", name: "Feira", parentId: "mercado" },
        { id: "lazer", name: "Lazer", parentId: null },
      ]),
    },
    person: {
      findAll: jest.fn(async () => [
        { id: "p1", name: "Ana" },
        { id: "p2", name: "Leo" },
      ]),
    },
    transaction: transactionRepo,
    creditCardPurchase: {
      findAllInstallmentsByTransactionMonth: jest.fn(async () => source.installments),
      findInstallmentsByTransactionMonth: jest.fn(async (id: string) =>
        byPerson(source.installments, id),
      ),
    },
    recurring: {
      findAllActiveByMonth: jest.fn(async () => source.rules),
      findActiveByPersonAndMonth: jest.fn(async (id: string) => byPerson(source.rules, id)),
    },
  };
}

const ask = (fakes = deps(), selectedPersonId?: string) =>
  answerExpenseQuestionUseCase(
    { question: "q", selectedPersonId, today: { year: 2026, month: 5 } },
    fakes as never,
  );

describe("answerExpenseQuestionUseCase", () => {
  it("matches the dashboard total", async () => {
    const report = buildAnnualReport({
      transactions: data.transactions,
      installments: data.installments,
      recurringRules: data.rules,
      year: 2026,
    });

    await expect(ask()).resolves.toMatchObject({
      kind: "total",
      total: report.months[2].expenses,
      months: [{ year: 2026, month: 3, total: report.months[2].expenses }],
      categoryLabel: null,
      personName: null,
    });
  });

  it("gives the model the category labels and people", async () => {
    const fakes = deps();

    await ask(fakes);

    expect(fakes.interpreter.interpret).toHaveBeenCalledWith("q", {
      categories: ["Mercado", "Feira", "Lazer"],
      people: ["Ana", "Leo"],
    });
  });

  it("includes subcategories of the asked category", async () => {
    await expect(ask(deps({ ...query, category: "Mercado" }))).resolves.toMatchObject({
      total: 10,
      categoryLabel: "Mercado",
    });
  });

  it.each([
    ["the named person over the selected one", "Leo", "p1", "Leo", 30],
    ["the selected person when none is named", null, "p1", "Ana", 15.5],
    ["everyone when the selected person no longer exists", null, "gone", null, 45.5],
  ])("uses %s", async (_name, person, selected, personName, total) => {
    await expect(ask(deps({ ...query, person }), selected)).resolves.toMatchObject({
      personName,
      total,
    });
  });

  it.each([
    ["unknown-category", { ...query, category: UNKNOWN }],
    ["unknown-person", { ...query, person: UNKNOWN }],
    ["unsupported", UNSUPPORTED_QUERY],
  ])("returns %s without reading expenses", async (kind, answer) => {
    const fakes = deps(answer);

    await expect(ask(fakes)).resolves.toEqual({ kind });
    expect(fakes.transaction.findByMonth).not.toHaveBeenCalled();
  });

  it("returns zero with no entries for an empty month", async () => {
    const fakes = deps(query, { transactions: [], installments: [], rules: [] });

    await expect(ask(fakes)).resolves.toMatchObject({ total: 0, entries: [] });
  });

  it("adds up a range month by month, matching the dashboard", async () => {
    const report = buildAnnualReport({
      transactions: data.transactions,
      installments: data.installments,
      recurringRules: data.rules,
      year: 2026,
    });
    const fakes = deps({ ...query, month: null, period: { kind: "last", months: 2 } });
    fakes.transaction.findByMonth = jest.fn(async (_year: number, month: number) =>
      month === 3 ? data.transactions : [],
    ) as never;
    fakes.creditCardPurchase.findAllInstallmentsByTransactionMonth = jest.fn(
      async (_year: number, month: number) => (month === 3 ? data.installments : []),
    ) as never;

    const answer = await answerExpenseQuestionUseCase(
      { question: "q", today: { year: 2026, month: 5 } },
      fakes as never,
    );

    const [march, april] = [report.months[2].expenses, report.months[3].expenses];
    expect(answer).toMatchObject({
      months: [
        { year: 2026, month: 3, total: march },
        { year: 2026, month: 4, total: april },
      ],
      total: march + april,
    });
  });

  it("cannot answer about a range wholly in the future", async () => {
    const fakes = deps({ ...query, month: null, period: { kind: "year", year: 2027 } });

    await expect(ask(fakes)).resolves.toEqual({ kind: "unsupported" });
  });

  it("lets an unavailable assistant through", async () => {
    const fakes = deps();
    fakes.interpreter.interpret.mockRejectedValue(new AssistantUnavailableError());

    await expect(ask(fakes)).rejects.toBeInstanceOf(AssistantUnavailableError);
  });
});
