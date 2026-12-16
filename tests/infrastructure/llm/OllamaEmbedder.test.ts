import { AssistantUnavailableError } from "../../../src/domain/errors";
import { CachedEmbedder, OllamaEmbedder } from "../../../src/infrastructure/llm/OllamaEmbedder";

const reply = (embeddings: number[][]) =>
  ({ ok: true, json: async () => ({ embeddings }) }) as Response;
const sent = (spy: jest.SpyInstance, call: number) => JSON.parse(spy.mock.calls[call][1].body);

afterEach(() => jest.restoreAllMocks());

it("sends the texts in batches and keeps their order", async () => {
  const spy = jest
    .spyOn(global, "fetch")
    .mockImplementation(async (_url, init) =>
      reply(JSON.parse(String(init?.body)).input.map((text: string) => [Number(text)])),
    );
  const texts = Array.from({ length: 70 }, (_, i) => String(i));

  const vectors = await new OllamaEmbedder("http://ollama", "bge-m3").embed(texts);

  expect(vectors.map((v) => v[0])).toEqual(texts.map(Number));
  expect(spy).toHaveBeenCalledTimes(2);
  expect(spy.mock.calls[0][0]).toBe("http://ollama/api/embed");
  expect(sent(spy, 0)).toMatchObject({ model: "bge-m3", keep_alive: "30m" });
});

it.each([
  ["a refused connection", () => Promise.reject(new Error("refused"))],
  ["a missing model", () => Promise.resolve({ ok: false, status: 404 } as Response)],
  ["a short reply", () => Promise.resolve(reply([]))],
])("reports %s as unavailable", async (_name, respond) => {
  jest.spyOn(global, "fetch").mockImplementation(respond);

  await expect(new OllamaEmbedder("http://ollama", "m").embed(["a"])).rejects.toThrow(
    AssistantUnavailableError,
  );
});

it("embeds each text only once", async () => {
  const embed = jest.fn(async (texts: string[]) => texts.map((t) => [t.length]));
  const cached = new CachedEmbedder({ embed });

  await cached.embed(["a", "bb", "a"]);

  await expect(cached.embed(["bb", "ccc"])).resolves.toEqual([[2], [3]]);
  expect(embed.mock.calls).toEqual([[["a", "bb"]], [["ccc"]]]);
});
