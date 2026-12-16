import { UNSUPPORTED_QUERY } from "../../../src/domain/entities/ExpenseQuery";
import { AssistantUnavailableError } from "../../../src/domain/errors";
import { OllamaQuestionInterpreter } from "../../../src/infrastructure/llm/OllamaQuestionInterpreter";

const context = { categories: ["Mercado", "Lazer"], people: ["Ana", "Felipe"] };
const valid = {
  action: "total",
  category: "Mercado",
  month: 3,
  year: null,
  relativeMonth: null,
  person: null,
};

function mockContent(content: string) {
  return jest.spyOn(global, "fetch").mockResolvedValue({
    ok: true,
    json: async () => ({ message: { content } }),
  } as Response);
}

const interpret = () =>
  new OllamaQuestionInterpreter("http://ollama", "m").interpret("quanto em mercado?", context);

afterEach(() => jest.restoreAllMocks());

describe("OllamaQuestionInterpreter", () => {
  it("sends the names in the prompt and as schema enums", async () => {
    const fetchSpy = mockContent(JSON.stringify(valid));

    await interpret();

    const [url, init] = fetchSpy.mock.calls[0];
    const body = JSON.parse(String(init?.body));
    expect(url).toBe("http://ollama/api/chat");
    expect(body).toMatchObject({ model: "m", stream: false, keep_alive: "30m" });
    expect(body.options.temperature).toBe(0);
    expect(body.format.properties.category.enum).toEqual(["Mercado", "Lazer", "unknown", null]);
    expect(body.format.properties.person.enum).toEqual(["Ana", "Felipe", "unknown", null]);
    expect(body.messages[1]).toEqual({ role: "user", content: "quanto em mercado?" });
    for (const name of [...context.categories, ...context.people]) {
      expect(body.messages[0].content).toContain(name);
    }
  });

  it("refuses shops and brands, not words that belong to a category", async () => {
    const fetchSpy = mockContent(JSON.stringify(valid));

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

  it("returns the parsed query", async () => {
    mockContent(JSON.stringify(valid));

    await expect(interpret()).resolves.toEqual(valid);
  });

  it.each([
    ["content that is not JSON", "claro! foi R$ 10"],
    ["month 13", JSON.stringify({ ...valid, month: 13 })],
    ["a category that is not listed", JSON.stringify({ ...valid, category: "Pets" })],
    ["a person that is not listed", JSON.stringify({ ...valid, person: "João" })],
    ["a year without a month", JSON.stringify({ ...valid, month: null, year: 2025 })],
    [
      "a year with a relative month but no month",
      JSON.stringify({ ...valid, month: null, year: 2025, relativeMonth: "current" }),
    ],
    ["unsupported with other fields set", JSON.stringify({ ...valid, action: "unsupported" })],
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
