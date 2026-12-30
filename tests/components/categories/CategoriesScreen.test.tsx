/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { CategoriesScreen } from "@/components/categories/CategoriesScreen";

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
const refresh = jest.fn();
const push = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push }),
  useSearchParams: () => new URLSearchParams(),
}));

const at = "2026-01-01T00:00:00.000Z";
const categories = [
  { id: "food", name: "Alimentação", parentId: null, level: 0, monthlyBudget: 1000, createdAt: at },
  { id: "mercado", name: "Supermercado", parentId: "food", level: 1, createdAt: at },
  { id: "home", name: "Moradia", parentId: null, level: 0, monthlyBudget: null, createdAt: at },
  { id: "luz", name: "Energia Elétrica", parentId: "home", level: 1, createdAt: at },
  { id: "receitas", name: "Receitas", parentId: null, level: 0, createdAt: at },
  { id: "salario", name: "Salário", parentId: "receitas", level: 1, createdAt: at },
];
const entries = {
  transactions: [
    { type: "EXPENSE", amount: 1200, categoryId: "mercado" },
    { type: "EXPENSE", amount: 300, categoryId: "luz" },
    { type: "INCOME", amount: 9000, categoryId: "salario" },
  ],
  installments: [],
};

const fetchMock = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
    if (url.includes("/merchants") && !init?.method) {
      return {
        ok: true,
        json: async () => ({
          merchants: [{ merchantKey: "carrefour", categoryId: "mercado", usageCount: 2 }],
        }),
      };
    }
    return { ok: true, json: async () => ({}) };
  });
  global.fetch = fetchMock as unknown as typeof fetch;
});

function renderScreen() {
  return render(
    <CategoriesScreen categories={categories} year={2026} month={12} entries={entries} />,
  );
}

// jsdom applies no CSS, so the desktop table and the phone list are both rendered.
const table = () => within(screen.getByRole("table"));
const phoneList = () => within(screen.getByRole("list", { name: "Categorias" }));

describe("CategoriesScreen", () => {
  it("shows the month's budget use in the subtitle", () => {
    renderScreen();
    expect(
      screen.getByText(/Orçamento do mês: R\$\s1\.200,00 de R\$\s1\.000,00 \(120%\)/),
    ).toBeInTheDocument();
  });

  it("lists groups by spending and flags the one over budget", () => {
    renderScreen();
    const rows = table().getAllByRole("row").slice(1);
    expect(within(rows[0]).getByText("Alimentação")).toBeInTheDocument();
    expect(within(rows[0]).getByText("120% · acima")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Moradia")).toBeInTheDocument();
    expect(within(rows[1]).getByText("—")).toBeInTheDocument();
  });

  it("expands a group to show its subcategories", () => {
    renderScreen();
    expect(table().queryByText("Supermercado")).not.toBeInTheDocument();
    fireEvent.click(table().getByRole("button", { name: "Expandir Alimentação" }));
    expect(table().getByText("Supermercado")).toBeInTheDocument();
  });

  it("opens the edit panel and saves the budget of a group", async () => {
    renderScreen();
    fireEvent.click(table().getByRole("button", { name: "Alimentação" }));
    const panel = await screen.findByRole("dialog", { name: "Editar · Alimentação" });
    expect(within(panel).getByLabelText(/Orçamento mensal/)).toHaveValue("R$ 1.000,00");

    fireEvent.click(within(panel).getByRole("button", { name: "Salvar" }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/categories/food",
        expect.objectContaining({ method: "PATCH" }),
      ),
    );
    const call = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/categories/food" && init?.method === "PATCH",
    );
    expect(JSON.parse(call?.[1].body)).toEqual({
      name: "Alimentação",
      parentId: null,
      monthlyBudget: 1000,
    });
    expect(refresh).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("adds a category from a side sheet", async () => {
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: "+ Nova categoria" }));
    const sheet = await screen.findByRole("dialog", { name: "Nova categoria" });
    fireEvent.change(within(sheet).getByLabelText("Nome"), { target: { value: "Pets" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Adicionar categoria" }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/categories",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ name: "Pets", parentId: null }),
        }),
      ),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("opens a new-subcategory sheet from a group's edit sheet", async () => {
    renderScreen();
    fireEvent.click(table().getByRole("button", { name: "Alimentação" }));
    const panel = await screen.findByRole("dialog", { name: "Editar · Alimentação" });
    fireEvent.click(within(panel).getByRole("button", { name: "+ Subcategoria" }));
    expect(await screen.findByRole("dialog", { name: "Nova subcategoria" })).toBeInTheDocument();
  });

  it("shows and forgets the merchants remembered for a category", async () => {
    renderScreen();
    fireEvent.click(table().getByRole("button", { name: "Alimentação" }));
    const chip = await screen.findByText("carrefour");
    expect(chip).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover regra carrefour" }));
    await waitFor(() => expect(screen.queryByText("carrefour")).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/categories/food/merchants?key=carrefour", {
      method: "DELETE",
    });
  });

  it("has no budget field for a subcategory", async () => {
    renderScreen();
    fireEvent.click(table().getByRole("button", { name: "Expandir Alimentação" }));
    fireEvent.click(table().getByRole("button", { name: "Supermercado" }));
    const panel = await screen.findByRole("dialog", { name: "Editar · Supermercado" });
    expect(within(panel).queryByLabelText(/Orçamento mensal/)).not.toBeInTheDocument();
  });

  it("shows the income of each subcategory of an income group", () => {
    renderScreen();
    fireEvent.click(table().getByRole("button", { name: "Expandir Receitas" }));
    const row = table().getByRole("button", { name: "Salário" }).closest("tr") as HTMLElement;
    expect(within(row).getByText(/\+R\$\s9\.000,00/)).toBeInTheDocument();
  });

  describe("on phones", () => {
    const group = (name: RegExp) => phoneList().getByRole("button", { name });

    it("expands and collapses a group by tapping it, without opening the edit sheet", () => {
      renderScreen();
      expect(group(/^Alimentação/)).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(group(/^Alimentação/));
      expect(group(/^Alimentação/)).toHaveAttribute("aria-expanded", "true");
      expect(phoneList().getByText("Supermercado")).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      fireEvent.click(group(/^Alimentação/));
      expect(phoneList().queryByText("Supermercado")).not.toBeInTheDocument();
    });

    it("shows the budget use of a group, or that it has none", () => {
      renderScreen();
      expect(group(/^Alimentação/)).toHaveTextContent(/de R\$\s1\.000,00/);
      expect(group(/^Alimentação/)).toHaveTextContent("120% · acima");
      expect(group(/^Moradia/)).toHaveTextContent("1 subcategoria · sem orçamento");
    });

    it("edits a group from its expanded area", async () => {
      renderScreen();
      fireEvent.click(group(/^Alimentação/));
      fireEvent.click(phoneList().getByRole("button", { name: "Editar grupo Alimentação" }));
      expect(
        await screen.findByRole("dialog", { name: "Editar · Alimentação" }),
      ).toBeInTheDocument();
    });

    it("edits a subcategory by tapping it", async () => {
      renderScreen();
      fireEvent.click(group(/^Alimentação/));
      fireEvent.click(phoneList().getByRole("button", { name: /^Supermercado/ }));
      expect(
        await screen.findByRole("dialog", { name: "Editar · Supermercado" }),
      ).toBeInTheDocument();
    });

    it("adds a category from the header's + button", async () => {
      renderScreen();
      fireEvent.click(screen.getByRole("button", { name: "Nova categoria" }));
      expect(await screen.findByRole("dialog", { name: "Nova categoria" })).toBeInTheDocument();
    });
  });
});
