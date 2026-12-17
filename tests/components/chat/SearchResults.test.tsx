/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { usePrivacy } from "@/components/layout/PrivacyProvider";

jest.mock("@/components/layout/PrivacyProvider", () => ({ usePrivacy: jest.fn() }));
const privacy = jest.mocked(usePrivacy);

const row = (description: string, amount: number, matchesAll: boolean) => ({
  description,
  date: "2026-03-05T00:00:00.000Z",
  endDate: null,
  personName: "Ana",
  categoryLabel: "Férias",
  amount,
  installments: 1,
  matchesAll,
});

const found = {
  words: ["passagem", "cruzeiro"],
  personName: null,
  month: null,
  year: null,
  unclearPeriod: false,
  related: [] as ReturnType<typeof row>[],
  relatedUnavailable: false,
  assistant: null as string | null,
  rows: [
    { ...row("Passagem cruzeiro", 4000, true), installments: 10 },
    row("Cruzeiro taxas", 600, false),
  ],
  recurring: [
    {
      ...row("Clube cruzeiro", 30, false),
      endDate: "2026-06-30T00:00:00.000Z",
      categoryLabel: null,
    },
  ],
};

function respond(body: unknown, status = 200) {
  global.fetch = jest.fn().mockResolvedValue({ ok: status < 400, json: async () => body });
}

function search(query = "passagem do cruzeiro") {
  render(<ChatPanel />);
  fireEvent.click(screen.getByRole("radio", { name: "Buscar pela descrição" }));
  submit(query);
}

function submit(query: string) {
  fireEvent.change(screen.getByLabelText("Sua pergunta"), { target: { value: query } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
}

// Currency is formatted with a non-breaking space.
const text = () => (document.body.textContent ?? "").replace(/\u00a0/g, " ");
const box = (name: RegExp) => screen.getByRole("checkbox", { name }) as HTMLInputElement;
const shows = (value: string) => waitFor(() => expect(text()).toContain(value));

beforeEach(() => privacy.mockReturnValue({ hidden: false, toggle: jest.fn() }));

it("searches the descriptions and totals only the rows with every word", async () => {
  respond(found);

  search();

  await shows("Total marcado: R$ 4.000,00");
  expect(global.fetch).toHaveBeenCalledWith(
    "/api/chat/search",
    expect.objectContaining({ body: JSON.stringify({ query: "passagem do cruzeiro" }) }),
  );
  expect(text()).toContain("Todas as pessoas, todos os meses");
  expect(text()).toContain("05/03/2026 · Ana · Férias · 10x");
  expect(box(/Passagem cruzeiro/).checked).toBe(true);
  expect(box(/Cruzeiro taxas/).checked).toBe(false);
});

it("recalculates as rows are ticked, and starts over on a new search", async () => {
  respond(found);
  search();
  await shows("Total marcado");

  fireEvent.click(box(/Cruzeiro taxas/));
  expect(text()).toContain("Total marcado: R$ 4.600,00");
  fireEvent.click(box(/Passagem cruzeiro/));
  expect(text()).toContain("Total marcado: R$ 600,00");

  submit("cruzeiro");
  await shows("Total marcado: R$ 4.000,00");
});

it("lists recurring expenses apart from the total", async () => {
  respond(found);

  search();

  await shows("Recorrentes (fora da soma)");
  expect(text()).toContain("desde 03/2026 até 06/2026");
  expect(text()).toContain("R$ 30,00 por mês");
  expect(screen.getAllByRole("checkbox")).toHaveLength(2);
});

it("names the person and month applied", async () => {
  respond({ ...found, personName: "Ana", month: 3, year: 2026 });

  search();

  await shows("Ana, março de 2026");
});

it.each([
  ["Nenhuma despesa encontrada.", { ...found, rows: [], recurring: [] }],
  ["Escreva o que você comprou.", { ...found, words: [], rows: [], recurring: [] }],
])("says %s", async (message, body) => {
  respond(body);

  search();

  await shows(message);
});

it("hides every amount in privacy mode", async () => {
  privacy.mockReturnValue({ hidden: true, toggle: jest.fn() });
  respond(found);

  search();

  await shows("R$ ••••••");
  expect(text()).not.toMatch(/4\.000|600|30,00/);
});

it("says so when the search fails", async () => {
  respond({ error: "x" }, 500);

  search();

  await shows("Não foi possível buscar agora.");
});

it("drops the previous answer when the choice changes", async () => {
  respond(found);
  search();
  await shows("Total marcado");

  fireEvent.click(screen.getByRole("radio", { name: "Total por categoria" }));

  expect(text()).not.toContain("Total marcado");
  expect(screen.getByRole("button", { name: "Perguntar" })).toBeDefined();
});

it("says when no row has every word, instead of only showing zero", async () => {
  respond({ ...found, rows: [row("Cruzeiro taxas", 600, false)] });

  search();

  await shows("Nenhuma linha tem tudo o que você buscou. Marque as que valem.");
});

it("asks for one period at a time", async () => {
  respond({ ...found, unclearPeriod: true, rows: [], recurring: [] });

  search();

  await shows("Busque um mês ou um ano por vez.");
  expect(text()).not.toContain("Nenhuma despesa encontrada.");
});

const byMeaning = { ...found, rows: [], recurring: [], related: [row("MSC cabine", 900, false)] };

it("offers related rows unticked and adds the ones ticked", async () => {
  respond(byMeaning);

  search();

  await shows("Talvez relacionadas");
  expect(text()).toContain("Nenhuma descrição tem essas palavras.");
  expect(text()).toContain("Total marcado: R$ 0,00");
  fireEvent.click(box(/MSC cabine/));
  expect(text()).toContain("Total marcado: R$ 900,00");
});

it("says when the meaning search is unavailable", async () => {
  respond({ ...found, relatedUnavailable: true });

  search();

  await shows("A busca por significado está indisponível agora.");
});

describe("asking the assistant to tick", () => {
  const button = () => screen.queryByRole("button", { name: "Marcar com o assistente" });

  it("repeats the answered search asking for picks, not the edited text", async () => {
    respond(found);
    search();
    await waitFor(() => expect(button()).not.toBeNull());

    respond({ ...found, assistant: "picked" });
    fireEvent.change(screen.getByLabelText("Sua pergunta"), { target: { value: "outra" } });
    fireEvent.click(button() as HTMLElement);

    await waitFor(() => expect(text()).toContain("Marcadas pelo assistente."));
    expect(global.fetch).toHaveBeenCalledWith(
      "/api/chat/search",
      expect.objectContaining({
        body: JSON.stringify({ query: "passagem do cruzeiro", pick: true }),
      }),
    );
    expect(button()).toBeNull();
  });

  it.each([
    ["nothing", "O assistente não marcou nenhuma linha; as marcações não mudaram."],
    ["unavailable", "O assistente está indisponível agora; as marcações não mudaram."],
  ])("says when the result is %s", async (assistant, message) => {
    respond({ ...found, assistant });

    search();

    await waitFor(() => expect(text()).toContain(message));
  });

  it("is not offered when there is nothing to search", async () => {
    respond({ ...found, words: [], rows: [], recurring: [] });

    search("quanto?");

    await waitFor(() => expect(text()).toContain("Escreva o que você comprou."));
    expect(button()).toBeNull();
  });
});
