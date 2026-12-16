import { NextRequest } from "next/server";
import { POST } from "../../../../../src/app/api/chat/search/route";
import { searchExpensesUseCase } from "../../../../../src/application/use-cases/SearchExpensesUseCase";

jest.mock("../../../../../src/app/api/_lib/repositories", () => ({
  createRepositories: () => ({}),
}));
jest.mock("../../../../../src/application/use-cases/SearchExpensesUseCase", () => ({
  searchExpensesUseCase: jest.fn(),
}));

const useCase = jest.mocked(searchExpensesUseCase);
const post = (body: string) =>
  POST(new NextRequest("http://localhost/api/chat/search", { method: "POST", body }));

beforeEach(() => jest.clearAllMocks());

it.each([
  ["empty", JSON.stringify({ query: " " })],
  ["over 500 characters", JSON.stringify({ query: "a".repeat(501) })],
  ["not JSON", "oi"],
])("rejects a body that is %s", async (_name, body) => {
  expect((await post(body)).status).toBe(400);
  expect(useCase).not.toHaveBeenCalled();
});

it("returns the answer of the search", async () => {
  useCase.mockResolvedValue({ rows: [] } as never);

  const response = await post(JSON.stringify({ query: " cruzeiro " }));

  expect(response.status).toBe(200);
  await expect(response.json()).resolves.toEqual({ rows: [] });
  expect(useCase.mock.calls[0][0]).toMatchObject({ query: "cruzeiro" });
});
