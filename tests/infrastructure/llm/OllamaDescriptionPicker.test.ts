import { AssistantUnavailableError } from "../../../src/domain/errors";
import { OllamaDescriptionPicker } from "../../../src/infrastructure/llm/OllamaDescriptionPicker";

const items = [
  { description: "Jogos PS5", category: "Lazer" },
  { description: "Pão", category: null },
];

const answer = (content: string, ok = true) =>
  ({
    ok,
    status: ok ? 200 : 500,
    json: async () => ({ message: { content } }),
  }) as Response;

/** One reply for each item, in order. */
const reply = (...contents: string[]) => {
  const spy = jest.spyOn(global, "fetch");
  for (const content of contents) spy.mockResolvedValueOnce(answer(content));
  return spy;
};

const YES = '{"matches":[1]}';
const NO = '{"matches":[]}';
const pick = () => new OllamaDescriptionPicker("http://ollama", "m").pick("video game", items);

afterEach(() => jest.restoreAllMocks());

it("asks about one description at a time and returns the chosen positions", async () => {
  const fetchSpy = reply(NO, YES);

  await expect(pick()).resolves.toEqual([1]);

  const bodies = fetchSpy.mock.calls.map((call) => JSON.parse(String(call[1]?.body)));
  expect(bodies.map((b) => b.messages[1].content)).toEqual([
    "Search: video game\n1. Jogos PS5 (category: Lazer)",
    "Search: video game\n1. Pão",
  ]);
  expect(bodies[0].format.properties.matches.items.enum).toEqual([1]);
  expect(bodies[0].options).toEqual({ temperature: 0 });
});

it.each([
  "not json",
  "{}",
  '{"matches":"1"}',
  '{"matches":[2]}',
])("does not pick the item on %s", async (content) => {
  reply(content, YES);

  await expect(pick()).resolves.toEqual([1]);
});

it("reports the model as unavailable when Ollama fails", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue(answer("", false));

  await expect(pick()).rejects.toThrow(AssistantUnavailableError);
});
