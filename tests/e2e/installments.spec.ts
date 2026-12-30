import { expect, type Page, test } from "@playwright/test";

/** Only the first card starts open; open them all so every row is in the page. */
async function expandAllCards(page: Page) {
  const expandAll = page.getByRole("button", { name: "Expandir todas" });
  if (await expandAll.isVisible()) await expandAll.click();
}

/**
 * The bill a purchase lands on is the one picked when entering it, so its rows can be a month or
 * more ahead of the purchase date. Wait for the expected rows at each month before stepping
 * forward: a bare count() can read a stale, pre-refresh 0 and skip permanently past the right
 * month, which is what made these searches flaky.
 */
async function rowsForDescription(page: Page, description: string, expected = 1) {
  const MONTHS_AHEAD = 4;
  const rows = page.getByRole("row").filter({ hasText: description });
  for (let month = 0; month <= MONTHS_AHEAD; month++) {
    try {
      // The list may still be refetching: a card that just got its first purchase appears after
      // the first expand, so keep expanding until the rows show up or the wait runs out.
      await expect(async () => {
        await expandAllCards(page);
        await expect(rows).toHaveCount(expected, { timeout: 500 });
      }).toPass({ timeout: 4000 });
      return rows;
    } catch {
      if (month === MONTHS_AHEAD) return rows;
      await page.getByRole("button", { name: "Próximo mês" }).click();
      await page.waitForLoadState("networkidle");
    }
  }
  return rows;
}

/**
 * Sets the shell's "Visualizar como" filter ("Casa" or a person's name). It renders as
 * segmented buttons, or as a select when the household has many people; the visible copy
 * (sidebar on desktop, top bar below lg) is the one used.
 */
async function chooseGlobalPerson(page: Page, name: string) {
  const select = page.getByRole("combobox", { name: "Visualizar como" }).filter({ visible: true });
  const option = select.locator("option", { hasText: name });
  const button = page
    .getByRole("group", { name: "Visualizar como" })
    .filter({ visible: true })
    .getByRole("button", { name, exact: true });

  await expect.poll(async () => (await option.count()) + (await button.count())).toBeGreaterThan(0);
  if ((await select.count()) > 0) {
    await select.selectOption({ label: name });
  } else {
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
  await page.waitForLoadState("networkidle");
}

/**
 * "Fatura (mês)" comes suggested from the card's closing day (the fixture closes on the 10th), so
 * it may point to next month. Tests pick the current month to keep the purchase in the monthly
 * view they search from.
 */
async function pickBillingMonth(page: Page) {
  await page.locator("#u-billing-month").click();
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

function fixtureName(
  key: "E2E_FIXTURE_CARD_NAME" | "E2E_FIXTURE_PERSON_NAME" | "E2E_FIXTURE_PERSON2_NAME",
) {
  const value = process.env[key];
  if (!value) throw new Error(`${key} was not provided by Playwright global setup`);
  return value;
}

test.describe("fatura cartão", () => {
  const fixtureCardName = fixtureName("E2E_FIXTURE_CARD_NAME");
  const fixturePersonName = fixtureName("E2E_FIXTURE_PERSON_NAME");
  const fixturePerson2Name = fixtureName("E2E_FIXTURE_PERSON2_NAME");

  test.beforeEach(async ({ page }) => {
    await page.goto("/installments");
  });

  test("page loads with header and actions", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Faturas", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Mês anterior" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Próximo mês" })).toBeVisible();
    await expect(page.getByRole("main").getByText(/\d+ cart(ão|ões)/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Nova compra" })).toBeVisible();

    await page.getByRole("button", { name: "Mais ações" }).click();
    await page.getByRole("menuitem", { name: "Novo estorno" }).click();
    await expect(page.getByRole("heading", { name: "Novo estorno" })).toBeVisible();
  });

  test("nova compra sheet opens and closes", async ({ page }) => {
    await page.getByRole("button", { name: "Nova compra" }).click();

    const dialog = page.getByRole("heading", { name: "Nova compra" });
    await expect(dialog).toBeVisible();
    await expect(page.getByLabel("Pessoa")).toBeVisible();
    await expect(page.locator('label:text-is("Valor")')).toBeVisible();
    await expect(page.locator('label:text-is("Cartão de crédito")')).toBeVisible();
    await expect(page.locator('label:text-is("Parcelas")')).toBeVisible();
    await expect(page.locator('label:text-is("Categoria")')).toBeVisible();
    await expect(page.getByLabel("Descrição")).toBeVisible();

    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect(dialog).not.toBeVisible();
  });

  test("create and delete a credit card purchase", async ({ page }) => {
    await page.getByRole("button", { name: "Nova compra" }).click();

    const personSelect = page.locator("#u-person");
    await expect
      .poll(() => personSelect.locator("option").count(), {
        message: "the E2E person fixture should be available",
      })
      .toBeGreaterThan(1);

    const cardSelect = page.locator("#u-card");
    await expect
      .poll(() => cardSelect.locator("option").count(), {
        message: "the E2E credit-card fixture should be available",
      })
      .toBeGreaterThan(1);

    const fixturePersonValue = await personSelect
      .locator("option", { hasText: fixturePersonName })
      .getAttribute("value");
    await personSelect.selectOption(fixturePersonValue ?? "");

    const fixtureCardValue = await cardSelect
      .locator("option", { hasText: fixtureCardName })
      .getAttribute("value");
    await cardSelect.selectOption(fixtureCardValue ?? "");

    await page.locator("#u-amount").fill("123,45");

    const description = `E2E ${Date.now()}`;
    await page.locator("#u-description").fill(description);
    await pickBillingMonth(page);

    await page.getByRole("button", { name: "Salvar", exact: true }).click();

    await expect(page.getByText("Transação salva com sucesso.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nova compra" })).not.toBeVisible();
    // The dialog closing doesn't guarantee the list's background refetch has landed yet.
    await page.waitForLoadState("networkidle");

    // The first installment bills on the picked month, which may be later than the
    // purchase date, so search forward if needed.
    const row = await rowsForDescription(page, description);
    await expect(row).toBeVisible();

    await row.getByRole("button", { name: "Ações" }).click();
    // Dropdown menu items are portaled to document.body, so query at page level.
    await page.getByRole("menuitem", { name: "Excluir compra" }).click();

    await expect(page.getByText("Compra excluída.")).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: description })).not.toBeVisible();
  });

  test("split a credit card purchase between two people", async ({ page }) => {
    await page.getByRole("button", { name: "Nova compra" }).click();

    const cardSelect = page.locator("#u-card");
    await expect
      .poll(() => cardSelect.locator("option").count(), {
        message: "the E2E credit-card fixture should be available",
      })
      .toBeGreaterThan(1);
    const fixtureCardValue = await cardSelect
      .locator("option", { hasText: fixtureCardName })
      .getAttribute("value");
    await cardSelect.selectOption(fixtureCardValue ?? "");

    await page.locator("#u-amount").fill("300,00");

    const splitButton = page.getByRole("button", { name: "Dividir" });
    await expect(splitButton).toBeEnabled();
    await splitButton.click();

    // The single-person "Pessoa" field is replaced by the split UI.
    await expect(page.getByLabel("Pessoa", { exact: true })).not.toBeVisible();

    const addPersonSelect = page.getByLabel("Adicionar pessoa");
    const addPersonButton = page.getByRole("button", { name: "Adicionar", exact: true });
    await addPersonSelect.selectOption({ label: fixturePersonName });
    await addPersonButton.click();
    await addPersonSelect.selectOption({ label: fixturePerson2Name });
    await addPersonButton.click();

    // Both rows should auto-split the total equally (R$ 150,00 each).
    await expect(page.getByLabel(`Valor de ${fixturePersonName}`)).toHaveValue("R$ 150,00");
    await expect(page.getByLabel(`Valor de ${fixturePerson2Name}`)).toHaveValue("R$ 150,00");
    await expect(page.getByText("Valores conferem com o total.")).toBeVisible();

    // Editing one person's share rebalances the other automatically.
    await page.getByLabel(`Valor de ${fixturePersonName}`).fill("200,00");
    await expect(page.getByLabel(`Valor de ${fixturePerson2Name}`)).toHaveValue("R$ 100,00");
    await expect(page.getByText("Valores conferem com o total.")).toBeVisible();

    const description = `E2E split ${Date.now()}`;
    await page.locator("#u-description").fill(description);
    await pickBillingMonth(page);

    const submitButton = page.getByRole("button", { name: "Salvar", exact: true });
    await expect(submitButton).toBeEnabled();
    await submitButton.click();

    await expect(page.getByText("Transação salva com sucesso.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nova compra" })).not.toBeVisible();
    await page.waitForLoadState("networkidle");

    // A split purchase creates one row per person, each with their own share of the total.
    // The first installment bills on the picked month, which may be later than the
    // purchase date, so search forward if needed.
    const rows = await rowsForDescription(page, description, 2);
    await expect(rows).toHaveCount(2);
    await expect(rows.filter({ hasText: "200,00" })).toBeVisible();
    await expect(rows.filter({ hasText: "100,00" })).toBeVisible();

    // A split purchase is a single CreditCardPurchase with one Installment row per person, so
    // deleting it removes both people's rows in one action.
    await rows.first().getByRole("button", { name: "Ações" }).click();
    await page.getByRole("menuitem", { name: "Excluir compra" }).click();
    await expect(page.getByText("Compra excluída.")).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: description })).toHaveCount(0);
  });

  test("create a purchase by entering the installment amount first", async ({ page }) => {
    await page.getByRole("button", { name: "Nova compra" }).click();

    const personSelect = page.locator("#u-person");
    await expect
      .poll(() => personSelect.locator("option").count(), {
        message: "the E2E person fixture should be available",
      })
      .toBeGreaterThan(1);
    const fixturePersonValue = await personSelect
      .locator("option", { hasText: fixturePersonName })
      .getAttribute("value");
    await personSelect.selectOption(fixturePersonValue ?? "");

    const cardSelect = page.locator("#u-card");
    await expect
      .poll(() => cardSelect.locator("option").count(), {
        message: "the E2E credit-card fixture should be available",
      })
      .toBeGreaterThan(1);
    const fixtureCardValue = await cardSelect
      .locator("option", { hasText: fixtureCardName })
      .getAttribute("value");
    await cardSelect.selectOption(fixtureCardValue ?? "");

    // The count is selectable before any amount exists, and typing the installment amount
    // derives the total — there is no entry mode to pick first.
    await page.locator("#u-installments").selectOption("3");
    await page.locator("#u-installment-amount").fill("50,00");
    await expect(page.locator("#u-amount")).toHaveValue("R$ 150,00");

    const description = `E2E parcela-first ${Date.now()}`;
    await page.locator("#u-description").fill(description);
    await pickBillingMonth(page);

    await page.getByRole("button", { name: "Salvar", exact: true }).click();

    await expect(page.getByText("Transação salva com sucesso.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nova compra" })).not.toBeVisible();
    await page.waitForLoadState("networkidle");

    // Total (R$ 150,00) split across 3 installments of R$ 50,00 each; search forward if the
    // first installment bills in a later month than the purchase date.
    const row = await rowsForDescription(page, description);
    await expect(row).toBeVisible();
    await expect(row).toContainText("50,00");
    await expect(row).toContainText("parcela 1 de 3");

    await row.getByRole("button", { name: "Ações" }).click();
    await page.getByRole("menuitem", { name: "Excluir compra" }).click();
    await expect(page.getByText("Compra excluída.")).toBeVisible();
    await expect(page.getByRole("row").filter({ hasText: description })).toHaveCount(0);
  });

  test("split defaults to the active global person filter", async ({ page }) => {
    await chooseGlobalPerson(page, fixturePersonName);

    await page.getByRole("button", { name: "Nova compra" }).click();

    const cardSelect = page.locator("#u-card");
    await expect
      .poll(() => cardSelect.locator("option").count(), {
        message: "the E2E credit-card fixture should be available",
      })
      .toBeGreaterThan(1);
    const fixtureCardValue = await cardSelect
      .locator("option", { hasText: fixtureCardName })
      .getAttribute("value");
    await cardSelect.selectOption(fixtureCardValue ?? "");

    // Pessoa is prefilled from the global filter before split is even toggled on.
    await expect(page.locator("#u-person option:checked")).toHaveText(fixturePersonName);

    await page.locator("#u-amount").fill("300,00");
    await page.getByRole("button", { name: "Dividir" }).click();

    // The filtered person is already seeded as the first split row with the full amount.
    await expect(page.getByLabel(`Valor de ${fixturePersonName}`)).toHaveValue("R$ 300,00");
    await expect(page.getByText("Valores conferem com o total.")).not.toBeVisible();

    const addPersonSelect = page.getByLabel("Adicionar pessoa");
    await addPersonSelect.selectOption({ label: fixturePerson2Name });
    await page.getByRole("button", { name: "Adicionar", exact: true }).click();
    await expect(page.getByLabel(`Valor de ${fixturePersonName}`)).toHaveValue("R$ 150,00");
    await expect(page.getByLabel(`Valor de ${fixturePerson2Name}`)).toHaveValue("R$ 150,00");
    await expect(page.getByText("Valores conferem com o total.")).toBeVisible();

    const description = `E2E split default ${Date.now()}`;
    await page.locator("#u-description").fill(description);
    await pickBillingMonth(page);
    await page.getByRole("button", { name: "Salvar", exact: true }).click();

    await expect(page.getByText("Transação salva com sucesso.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nova compra" })).not.toBeVisible();
    await page.waitForLoadState("networkidle");

    // The global filter is still scoped to fixturePersonName, so only their own row is visible
    // here — the other person's row exists (proven by the two-row assertion in the split test
    // above) but is correctly hidden from this filtered view.
    const row = await rowsForDescription(page, description);
    await expect(row).toHaveCount(1);

    // Reset the global filter so it doesn't leak into other tests.
    await chooseGlobalPerson(page, "Casa");

    // Clean up via the API rather than the UI: the filtered list view was still settling from
    // the just-reset global filter, which made the "Ações" menu an unreliable click target here.
    const purchasesResponse = await page.request.get("/api/credit-card-purchases");
    const { purchases } = (await purchasesResponse.json()) as {
      purchases: { id: string; description: string }[];
    };
    const purchase = purchases.find((p) => p.description === description);
    expect(
      purchase,
      "the split purchase created above should be findable via the API",
    ).toBeTruthy();
    const deleteResponse = await page.request.delete(`/api/credit-card-purchases/${purchase?.id}`);
    expect(deleteResponse.ok()).toBeTruthy();
  });
});
