import { NextRequest } from "next/server";
import { POST } from "../../../../src/app/api/chat/route";
import { answerExpenseQuestionUseCase } from "../../../../src/application/use-cases/AnswerExpenseQuestionUseCase";
import { AssistantUnavailableError } from "../../../../src/domain/errors";

jest.mock("../../../../src/app/api/_lib/repositories", () => ({ createRepositories: () => ({}) }));
jest.mock("../../../../src/application/use-cases/AnswerExpenseQuestionUseCase", () => ({
  answerExpenseQuestionUseCase: jest.fn(),
}));

const useCase = jest.mocked(answerExpenseQuestionUseCase);

const post = (body: string, cookie = "") =>
  POST(new NextRequest("http://localhost/api/chat", { method: "POST", body, headers: { cookie } }));

beforeEach(() => {
  jest.clearAllMocks();
  useCase.mockResolvedValue({ kind: "unsupported" });
});
afterEach(() => jest.useRealTimers());

describe("POST /api/chat", () => {
  it.each([
    ["empty", JSON.stringify({ question: "" })],
    ["blank", JSON.stringify({ question: "   " })],
    ["over 500 characters", JSON.stringify({ question: "a".repeat(501) })],
    ["not JSON", "oi"],
  ])("rejects a body that is %s", async (_name, body) => {
    expect((await post(body)).status).toBe(400);
    expect(useCase).not.toHaveBeenCalled();
  });

  it("returns the answer and passes the selected person", async () => {
    const response = await post(JSON.stringify({ question: " oi " }), "global-person-id=p1");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ kind: "unsupported" });
    expect(useCase.mock.calls[0][0]).toMatchObject({ question: "oi", selectedPersonId: "p1" });
  });

  it("is still in the old month late on its last day in Brazil", async () => {
    jest.useFakeTimers().setSystemTime(new Date("2027-01-01T01:00:00Z"));

    await post(JSON.stringify({ question: "oi" }));

    expect(useCase.mock.calls[0][0].today).toEqual({ year: 2026, month: 12 });
  });

  it("answers 503 when the assistant is unavailable", async () => {
    useCase.mockRejectedValue(new AssistantUnavailableError());

    expect((await post(JSON.stringify({ question: "oi" }))).status).toBe(503);
  });
});
