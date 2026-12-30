import { expect, test } from "@playwright/test";

test.describe("dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dashboard");
  });

  test("page loads with header and year navigation", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Visão geral", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ano anterior" })).toBeVisible();
  });

  test("annual summary renders (or fails gracefully)", async ({ page }) => {
    const summary = page.getByRole("heading", { name: /Resumo de \d{4}/ });
    const failure = page.getByText("Falha ao carregar o resumo do ano.");
    await expect(summary.or(failure).first()).toBeVisible();
  });

  test("monthly section shows the month balance", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Gastos mensais" })).toBeVisible();
    const balance = page.getByRole("region", { name: "Balanço do mês" });
    await expect(balance.getByText("Saldo do mês")).toBeVisible();
    await expect(balance.getByText("Receitas")).toBeVisible();
    await expect(balance.getByText("Despesas")).toBeVisible();
  });

  test("category breakdown links to transactions", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Despesas por categoria" })).toBeVisible();
    const link = page.getByRole("link", { name: /Ver transações/ });
    await expect(link).toHaveAttribute("href", "/transactions");
  });

  test("app shell offers navigation on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const nav = page.getByRole("navigation", { name: "Principal" }).first();
    await expect(nav.getByRole("link", { name: "Visão geral" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
