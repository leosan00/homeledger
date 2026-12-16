/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { usePrivacy } from "@/components/layout/PrivacyProvider";

jest.mock("@/components/layout/PrivacyProvider", () => ({ usePrivacy: jest.fn() }));
const privacy = jest.mocked(usePrivacy);

const total = {
  kind: "total",
  total: 1234.56,
  entries: [
    { date: "2026-03-05T00:00:00.000Z", description: "Feira", amount: 1000, personId: "p" },
    { date: null, description: "Padaria", amount: 234.56, personId: "p" },
  ],
  categoryLabel: "Mercado",
  months: [{ year: 2026, month: 3, total: 1234.56 }],
  personName: null,
};

function respond(body: unknown, status = 200) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 400, json: async () => body });
}

function ask(question = "quanto?") {
  render(<ChatPanel />);
  fireEvent.change(screen.getByLabelText("Sua pergunta"), { target: { value: question } });
  fireEvent.click(screen.getByRole("button", { name: "Perguntar" }));
}

const text = () => (document.body.textContent ?? "").replace(/ /g, " ");

beforeEach(() => privacy.mockReturnValue({ hidden: false, toggle: jest.fn() }));

describe("ChatPanel", () => {
  it("sends the question and shows the total, its interpretation and the entries", async () => {
    respond(total);

    ask("quanto em mercado em março?");

    await waitFor(() =>
      expect(text()).toContain(
        "Mercado, março de 2026, todas as pessoas: R$ 1.234,56 (2 lançamentos)",
      ),
    );
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/chat",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ question: "quanto em mercado em março?" }),
      }),
    );
    expect(text()).toContain("05/03/2026");
    expect(text()).toContain("Padaria");
  });

  it("names all categories, one person and a single entry", async () => {
    respond({
      ...total,
      categoryLabel: null,
      personName: "Ana",
      total: 1000,
      entries: total.entries.slice(0, 1),
    });

    ask();

    await waitFor(() =>
      expect(text()).toContain(
        "Todas as categorias, março de 2026, Ana: R$ 1.000,00 (1 lançamento)",
      ),
    );
  });

  it("names a range and shows each month's total", async () => {
    respond({
      ...total,
      months: [
        { year: 2025, month: 12, total: 1000 },
        { year: 2026, month: 1, total: 234.56 },
      ],
    });

    ask();

    await waitFor(() =>
      expect(text()).toContain("Mercado, dezembro de 2025 a janeiro de 2026, todas as pessoas"),
    );
    expect(text()).toContain("dezembro de 2025R$ 1.000,00");
    expect(text()).toContain("janeiro de 2026R$ 234,56");
  });

  it("shortens a range within one year", async () => {
    respond({
      ...total,
      months: [
        { year: 2026, month: 9, total: 1 },
        { year: 2026, month: 11, total: 2 },
      ],
    });

    ask();

    await waitFor(() => expect(text()).toContain("setembro a novembro de 2026"));
  });

  it("hides every amount in privacy mode", async () => {
    privacy.mockReturnValue({ hidden: true, toggle: jest.fn() });
    respond(total);

    ask();

    await waitFor(() => expect(text()).toContain("R$ ••••••"));
    expect(text()).not.toMatch(/1\.234|1\.000|234,56/);
  });

  it("blocks a second question while waiting", () => {
    global.fetch = jest.fn(() => new Promise<Response>(() => {}));

    ask();

    expect(screen.getByRole("button", { name: "Perguntar" })).toHaveProperty("disabled", true);
    expect(text()).toContain("Pensando… pode levar alguns segundos");
  });

  it("does not send a blank question", () => {
    respond(total);

    ask("   ");

    expect(global.fetch).not.toHaveBeenCalled();
  });

  it.each([
    ["unsupported", 'Ainda não sei responder isso. Tente: "Quanto gastei em mercado em março?"'],
    ["unknown-category", "Não encontrei essa categoria."],
    ["unknown-person", "Não encontrei essa pessoa."],
  ])("explains %s", async (kind, message) => {
    respond({ kind });

    ask();

    await waitFor(() => expect(text()).toContain(message));
  });

  it.each([
    ["the server is unavailable", () => respond({ error: "x" }, 503)],
    [
      "the network fails",
      () => {
        global.fetch = jest.fn().mockRejectedValue(new Error("offline"));
      },
    ],
  ])("says so when %s", async (_name, arrange) => {
    arrange();

    ask();

    await waitFor(() => expect(text()).toContain("O assistente está indisponível no momento."));
  });
});
