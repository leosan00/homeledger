import { UNSUPPORTED_QUERY } from "../../../src/domain/entities/ExpenseQuery";
import { AssistantUnavailableError } from "../../../src/domain/errors";
import { OllamaQuestionInterpreter } from "../../../src/infrastructure/llm/OllamaQuestionInterpreter";

const context = { categories: ["Mercado", "Lazer"], people: ["Ana", "Felipe"] };
const reply = { action: "total", subject: "comida", category: "Mercado", person: null };
const valid = { action: "total", category: "Mercado", person: null };
const none = { month: null, year: null, relativeMonth: null };

function mockContent(content: string) {
  return jest.spyOn(global, "fetch").mockResolvedValue({
    ok: true,
    json: async () => ({ message: { content } }),
  } as Response);
}

const interpret = (question = "quanto em comida?") =>
  new OllamaQuestionInterpreter("http://ollama", "m").interpret(question, context);

afterEach(() => jest.restoreAllMocks());

describe("OllamaQuestionInterpreter", () => {
  it("sends the names in the prompt and as schema enums", async () => {
    const fetchSpy = mockContent(JSON.stringify(reply));

    await interpret();

    const [url, init] = fetchSpy.mock.calls[0];
    const body = JSON.parse(String(init?.body));
    expect(url).toBe("http://ollama/api/chat");
    expect(body).toMatchObject({ model: "m", stream: false, keep_alive: "30m" });
    expect(body.options.temperature).toBe(0);
    expect(body.format.properties.category.enum).toEqual(["Mercado", "Lazer", "unknown", null]);
    expect(body.format.properties.person.enum).toEqual(["Ana", "Felipe", "unknown", null]);
    expect(body.messages[1]).toEqual({ role: "user", content: "quanto em comida?" });
    for (const name of [...context.categories, ...context.people]) {
      expect(body.messages[0].content).toContain(name);
    }
  });

  it("refuses shops and brands, not words that belong to a category", async () => {
    const fetchSpy = mockContent(JSON.stringify(reply));

    await interpret();

    const prompt = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body)).messages[0].content;
    expect(prompt).toContain("clearly belongs to a listed category");
    expect(prompt).toContain("specific shop or brand");
    expect(prompt).not.toContain("brand or item");
  });

  it("keeps the cause when unavailable, to tell a missing model from a refused connection", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({ ok: false, status: 404 } as Response);

    await expect(interpret()).rejects.toMatchObject({
      cause: expect.objectContaining({ message: "Ollama answered 404" }),
    });
  });

  it("does not ask the model for dates", async () => {
    const fetchSpy = mockContent(JSON.stringify(reply));

    await interpret();

    const { format } = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
    expect(Object.keys(format.properties)).toEqual(["action", "subject", "category", "person"]);
  });

  it("takes the dates from the question, whatever the model adds", async () => {
    mockContent(JSON.stringify({ ...reply, month: 1, relativeMonth: "current" }));

    await expect(interpret("mercado em março de 2026")).resolves.toEqual({
      ...valid,
      month: 3,
      year: 2026,
      relativeMonth: null,
    });
  });

  it("is unsupported for a period that cannot be totalled, without asking the model", async () => {
    const fetchSpy = mockContent(JSON.stringify(reply));

    await expect(interpret("quanto gastei em 2026?")).resolves.toEqual(UNSUPPORTED_QUERY);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each([
    ["drops a listed person the question does not name", "quanto em comida?", "Ana", null],
    ["uses the listed person the question names", "quanto a ana gastou?", null, "Ana"],
    ["keeps unknown for a name that is not listed", "quanto o João gastou?", "unknown", "unknown"],
  ])("%s", async (_name, question, fromModel, person) => {
    mockContent(JSON.stringify({ ...reply, subject: null, person: fromModel }));

    await expect(interpret(question)).resolves.toEqual({
      ...valid,
      ...none,
      category: null,
      person,
    });
  });

  it("is unsupported when two people are named", async () => {
    mockContent(JSON.stringify(reply));

    await expect(interpret("quanto Ana e Felipe gastaram?")).resolves.toEqual(UNSUPPORTED_QUERY);
  });

  it.each([
    ["no subject", "qual o total gasto em maio?", null],
    ["a subject of filler words only", "qual o total gasto em maio?", "total gasto em maio"],
    ["a person as the subject", "quanto a Ana gastou?", "Ana"],
  ])("totals everything when there is %s", async (_name, question, subject) => {
    mockContent(JSON.stringify({ ...reply, subject }));

    await expect(interpret(question)).resolves.toMatchObject({ action: "total", category: null });
  });

  it("keeps the category when the subject is in the question, ignoring accents", async () => {
    mockContent(JSON.stringify({ ...reply, subject: "remedio" }));

    await expect(interpret("gastos com remédio")).resolves.toMatchObject({ category: "Mercado" });
  });

  it("is unsupported when the subject is not in the question", async () => {
    mockContent(JSON.stringify({ ...reply, subject: "padaria" }));

    await expect(interpret("qual o total gasto?")).resolves.toEqual(UNSUPPORTED_QUERY);
  });

  it("takes a category the question names over the model's choice", async () => {
    mockContent(JSON.stringify({ ...reply, subject: null, category: "Lazer" }));

    await expect(interpret("quanto em mercado?")).resolves.toMatchObject({ category: "Mercado" });
  });

  it("is unsupported when the question names two categories", async () => {
    mockContent(JSON.stringify({ ...reply, subject: null }));

    await expect(interpret("mercado e lazer")).resolves.toEqual(UNSUPPORTED_QUERY);
  });

  it("gives the model worked examples", async () => {
    const fetchSpy = mockContent(JSON.stringify(reply));

    await interpret();

    const prompt = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body)).messages[0].content;
    expect(prompt).toContain("Examples");
  });

  it.each([
    ["content that is not JSON", "claro! foi R$ 10"],
    ["a category that is not listed", JSON.stringify({ ...reply, category: "Pets" })],
    ["a person that is not listed", JSON.stringify({ ...reply, person: "João" })],
    ["unsupported with other fields set", JSON.stringify({ ...reply, action: "unsupported" })],
  ])("returns unsupported for %s", async (_name, content) => {
    mockContent(content);

    await expect(interpret()).resolves.toEqual(UNSUPPORTED_QUERY);
  });

  it("is unavailable when Ollama cannot be reached or times out", async () => {
    jest.spyOn(global, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));

    await expect(interpret()).rejects.toBeInstanceOf(AssistantUnavailableError);
  });

  it("is unavailable on an HTTP error, such as a model that was not pulled", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({ ok: false, status: 404 } as Response);

    await expect(interpret()).rejects.toBeInstanceOf(AssistantUnavailableError);
  });
});
