import { UNKNOWN, UNSUPPORTED_QUERY } from "../../../src/domain/entities/ExpenseQuery";
import { OllamaQuestionInterpreter } from "../../../src/infrastructure/llm/OllamaQuestionInterpreter";

// Every case here once produced a confident total of the wrong thing.
const context = {
  categories: ["Mercado", "Feira", "Aluguel", "Água", "Trabalho", "Uber/Taxi", "Roupas"],
  people: ["Leonardo Santos", "Ana"],
};

type Reply = { subject?: string | null; category?: string | null; person?: string | null };

function interpret(question: string, reply: Reply = {}) {
  const content = JSON.stringify({
    action: "total",
    subject: null,
    category: null,
    person: null,
    ...reply,
  });
  jest.spyOn(global, "fetch").mockResolvedValue({
    ok: true,
    json: async () => ({ message: { content } }),
  } as Response);
  return new OllamaQuestionInterpreter("http://ollama", "m").interpret(question, context);
}

afterEach(() => jest.restoreAllMocks());

describe("never totals more, or other, than was asked", () => {
  const jardinagem = "Quanto gastei com jardinagem em setembro?";

  it.each([
    ["no subject, unknown category", { category: UNKNOWN }],
    ["a filler subject, unknown category", { subject: "gastos", category: UNKNOWN }],
    ["a subject with no category", { subject: "jardinagem" }],
  ])("reports an unknown category for %s", async (_name, reply) => {
    await expect(interpret(jardinagem, reply)).resolves.toMatchObject({ category: UNKNOWN });
  });

  it("refuses when the model names a category but drops the subject", async () => {
    await expect(
      interpret("Quanto gastei com o carro?", { category: "Uber/Taxi" }),
    ).resolves.toEqual(UNSUPPORTED_QUERY);
  });

  it.each([
    ["a first name only", "Quanto o Leonardo gastou em março?", "Leonardo Santos"],
    ["a nickname", "Quanto a Aninha gastou em março?", "Ana"],
    ["an unlisted name the model ignores", "Quanto o leo gastou em março?", null],
  ])("does not total everyone for %s", async (_name, question, person) => {
    await expect(interpret(question, { person })).resolves.toEqual(UNSUPPORTED_QUERY);
  });

  it.each([
    "quanto gastei em fev?",
    "gastos de set",
    "quanto gastei no mês 3?",
    "quanto gastei no mês retrasado?",
    "quanto gastei no mês que passou?",
    "quanto gastei nos últimos 30 dias?",
    "quanto gastei nos ultimos dias?",
    "quanto gastei no sábado?",
    "quanto gastei na sexta-feira?",
    "quanto gastei no início do mês?",
    "quanto gastei no Natal?",
    "quanto gastei em 15/03/2026?",
    "quanto gastei em dezembro passado?",
    "quanto gastei até março?",
    "quanto gastei a partir de março?",
    "gasto médio por mês",
    "estou gastando mais que em março?",
    "quanto gastei sem contar aluguel em março?",
    "quanto gastei fora o aluguel?",
    "quanto gastei no Mercado Livre?",
    "quanto gastei em água de coco?",
    "quanto gastei com almoço no trabalho?",
    "gastos acima de 2000 reais em março",
  ])("refuses: %s", async (question) => {
    await expect(interpret(question)).resolves.toEqual(UNSUPPORTED_QUERY);
  });

  it.each([
    ["nos últimos 3 meses", { kind: "last", months: 3 }],
    ["de janeiro a março", { kind: "between", from: 1, to: 3, year: null }],
    ["desde março", { kind: "since", month: 3, year: null }],
    ["em 2026", { kind: "year", year: 2026 }],
  ])("totals a category %s", async (when, period) => {
    const question = `quanto gastei em mercado ${when}?`;

    await expect(interpret(question, { subject: when })).resolves.toMatchObject({
      action: "total",
      category: "Mercado",
      period,
    });
  });

  it("does not report a person nobody mentioned", async () => {
    await expect(
      interpret("quanto gastei em mercado?", { person: UNKNOWN }),
    ).resolves.toMatchObject({ category: "Mercado", person: null });
  });
});

describe("a period the model refuses", () => {
  const refused = (question: string) => {
    const content = JSON.stringify({
      action: "unsupported",
      subject: null,
      category: null,
      person: null,
    });
    jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ message: { content } }),
    } as Response);
    return new OllamaQuestionInterpreter("http://ollama", "m").interpret(question, context);
  };

  it("is still everything spent, when the question says nothing else", async () => {
    await expect(refused("quanto a Ana gastou em 2026?")).resolves.toMatchObject({
      action: "total",
      category: null,
      person: "Ana",
      period: { kind: "year", year: 2026 },
    });
  });

  it.each([
    "quanto ganhei em 2026?",
    "qual categoria gastei mais em 2026?",
    "quanto a Ana e o Leonardo Santos gastaram em 2026?",
    "quanto gastei em março?",
  ])("stays refused: %s", async (question) => {
    await expect(refused(question)).resolves.toEqual(UNSUPPORTED_QUERY);
  });
});
