import { expect, type Locator, type Page, test } from "@playwright/test";

/** Card rows always need their bill: picks the current month in the row's "Fatura" picker. */
async function pickRowBill(page: Page, row: Locator) {
  await row.getByRole("button", { name: "Fatura" }).click();
  await pickCurrentMonth(page);
}

/**
 * Picks the current month in an open month picker. The picker opens on the suggested bill's year,
 * which is next year for a purchase after the card's closing day in December, so go back a year
 * when the current month is not on screen.
 */
async function pickCurrentMonth(page: Page) {
  const label = new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const month = page.getByRole("button", { name: label, exact: true });
  await expect(page.getByRole("button", { name: "Ano anterior" })).toBeVisible();
  if (!(await month.isVisible())) await page.getByRole("button", { name: "Ano anterior" }).click();
  await month.click();
}

function fixtureName(key: "E2E_FIXTURE_CARD_NAME" | "E2E_FIXTURE_PERSON_NAME") {
  const value = process.env[key];
  if (!value) throw new Error(`${key} was not provided by Playwright global setup`);
  return value;
}

test.describe("bulk add credit card purchases", () => {
  const fixtureCardName = fixtureName("E2E_FIXTURE_CARD_NAME");
  const fixturePersonName = fixtureName("E2E_FIXTURE_PERSON_NAME");

  test.beforeEach(async ({ page }) => {
    await page.goto("/transactions/bulk-add");
  });

  test("the old credit-card bulk page redirects to the unified page", async ({ page }) => {
    await page.goto("/credit-cards/bulk-add");

    await expect(page).toHaveURL(/\/transactions\/bulk-add$/);
    await expect(page.getByRole("heading", { name: "Lançar vários" })).toBeVisible();
  });

  test("add a single and a 3x purchase on a card from the Pagamento column", async ({ page }) => {
    const rows = page.getByTestId("bulk-add-row");
    const firstRow = rows.nth(0);
    const payment = firstRow.getByLabel("Pagamento / Fonte");
    const cardOption = payment.locator("option", { hasText: fixtureCardName });
    await expect
      .poll(() => cardOption.count(), { message: "the E2E credit-card fixture should be listed" })
      .toBeGreaterThan(0);
    const cardValue = (await cardOption.first().getAttribute("value")) ?? "";

    const personSelect = firstRow.getByLabel("Pessoa");
    await expect
      .poll(() => personSelect.locator("option").count(), {
        message: "the E2E person fixture should be available",
      })
      .toBeGreaterThan(1);
    const personValue =
      (await personSelect
        .locator("option", { hasText: fixturePersonName })
        .getAttribute("value")) ?? "";

    // Set the defaults once; the starter row and every new row follow them.
    const defaults = page.getByRole("region", { name: "Valores padrão" });
    await defaults.getByLabel("Pagamento").selectOption(cardValue);
    await defaults.getByLabel("Pessoa").selectOption(personValue);

    const descriptionA = `E2E bulk purchase A ${Date.now()}`;
    await firstRow.getByLabel("Valor total").fill("111,00");
    await firstRow.getByLabel("Descrição").fill(descriptionA);
    await pickRowBill(page, firstRow);
    await firstRow.getByLabel("Descrição").press("Enter");
    await expect(rows).toHaveCount(2);

    const descriptionB = `E2E bulk purchase B ${Date.now()}`;
    const secondRow = rows.nth(1);
    await expect(secondRow.getByLabel("Pagamento / Fonte")).toHaveValue(cardValue);
    await secondRow.getByLabel("Número de parcelas").selectOption("3");
    await secondRow.getByLabel("Valor total").fill("300,00");
    await expect(secondRow.getByLabel("Valor da parcela")).toHaveValue("R$ 100,00");
    await secondRow.getByLabel("Descrição").fill(descriptionB);
    await pickRowBill(page, secondRow);

    await page.getByRole("button", { name: "Salvar 2 lançamentos" }).click();

    await expect(page.getByText(/lançamento\(s\) salvo\(s\)\./)).toBeVisible();
    await expect(page).toHaveURL(/\/transactions$/);

    const purchasesResponse = await page.request.get("/api/credit-card-purchases");
    expect(purchasesResponse.ok()).toBe(true);
    const { purchases } = (await purchasesResponse.json()) as {
      purchases: Array<{ id: string; description: string }>;
    };
    const createdPurchases = purchases.filter((purchase) =>
      [descriptionA, descriptionB].includes(purchase.description),
    );
    expect(createdPurchases).toHaveLength(2);

    for (const purchase of createdPurchases) {
      const cleanupResponse = await page.request.delete(
        `/api/credit-card-purchases/${purchase.id}`,
      );
      expect(cleanupResponse.ok()).toBe(true);
    }
  });

  test("split a card purchase between two people", async ({ page }) => {
    const row = page.getByTestId("bulk-add-row").nth(0);
    const payment = row.getByLabel("Pagamento / Fonte");
    const cardOption = payment.locator("option", { hasText: fixtureCardName });
    await expect.poll(() => cardOption.count()).toBeGreaterThan(0);
    await payment.selectOption((await cardOption.first().getAttribute("value")) ?? "");

    const personSelect = row.getByLabel("Pessoa");
    const fixtureOption = personSelect.locator("option", { hasText: fixturePersonName });
    await expect.poll(() => fixtureOption.count()).toBeGreaterThan(0);
    // The first option is the placeholder; a split needs someone besides the fixture person.
    if ((await personSelect.locator("option").count()) < 3) {
      test.skip(true, "Splitting needs at least two people in the database.");
    }
    await personSelect.selectOption((await fixtureOption.first().getAttribute("value")) ?? "");

    const description = `E2E bulk split ${Date.now()}`;
    await row.getByLabel("Valor total").fill("90,00");
    await row.getByLabel("Descrição").fill(description);
    await pickRowBill(page, row);
    await row.getByRole("button", { name: "Dividir" }).click();
    // In a household of two the other person is already there; otherwise pick one.
    const add = row.getByLabel("Adicionar pessoa");
    if ((await row.getByRole("button", { name: "Remover", exact: true }).count()) < 2) {
      await add.selectOption({ index: 1 });
      await row.getByRole("button", { name: "Adicionar", exact: true }).click();
    }
    await expect(row.getByText("Valores conferem com o total.")).toBeVisible();

    await page.getByRole("button", { name: "Salvar 1 lançamento" }).click();
    await expect(page).toHaveURL(/\/transactions$/);

    const response = await page.request.get("/api/credit-card-purchases");
    const { purchases } = (await response.json()) as {
      purchases: Array<{ id: string; description: string }>;
    };
    const created = purchases.filter((purchase) => purchase.description === description);
    expect(created).toHaveLength(1);
    const cleanup = await page.request.delete(`/api/credit-card-purchases/${created[0].id}`);
    expect(cleanup.ok()).toBe(true);
  });
});
