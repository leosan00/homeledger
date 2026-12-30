import { expect, test } from "@playwright/test";

test.describe("cartões de crédito", () => {
  // The dev server can throw a transient SSR error on the first parallel hit of a
  // route it hasn't compiled yet (Next.js fast-refresh flakiness, unrelated to this
  // test); retry once locally instead of failing the whole suite run over it.
  test.describe.configure({ retries: 1 });

  test.beforeEach(async ({ page }) => {
    await page.goto("/credit-cards");
  });

  test("page loads with header", async ({ page }) => {
    await expect(
      page.getByRole("heading", { name: "Cartões", exact: true, level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "+ Novo cartão" })).toBeVisible();
  });

  test("novo cartão sheet opens and closes", async ({ page }) => {
    await page.getByRole("button", { name: "+ Novo cartão" }).click();

    const title = page.getByRole("heading", { name: "Novo cartão", exact: true });
    await expect(title).toBeVisible();
    await expect(page.getByLabel("Nome do cartão")).toBeVisible();
    await expect(page.getByLabel("Dia de fechamento", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Dia de vencimento")).toBeVisible();
    await expect(page.getByLabel("Programa de milhas")).toBeVisible();

    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect(title).not.toBeVisible();
  });

  test("create and delete a credit card", async ({ page }) => {
    await page.getByRole("button", { name: "+ Novo cartão" }).click();

    const name = `E2E Card ${Date.now()}`;
    await page.locator("#cc-name").fill(name);
    await page.locator("#cc-closure-day").fill("10");
    await page.locator("#cc-due-day").fill("20");
    // The radio is visually hidden (sr-only) behind its swatch; click the swatch like a user.
    await page.getByTitle("Azul").click();
    await expect(page.getByLabel("Azul")).toBeChecked();

    await page.getByRole("button", { name: "Salvar" }).click();

    await expect(page.getByText("Cartão criado com sucesso.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Novo cartão", exact: true })).not.toBeVisible();

    const tile = page.getByRole("article", { name });
    await expect(tile).toBeVisible();
    await expect(tile.getByText("dia 10")).toBeVisible();
    await expect(tile.getByText("dia 20")).toBeVisible();

    await tile.getByRole("button", { name: `Ações de ${name}` }).click();
    // Dropdown menu items are portaled to document.body, so query at page level.
    await page.getByRole("menuitem", { name: "Excluir" }).click();

    await expect(page.getByText("Cartão excluído.")).toBeVisible();
    await expect(tile).not.toBeVisible();
  });
});
