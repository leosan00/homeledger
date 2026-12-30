import { expect, test } from "@playwright/test";

test.describe("API input contracts", () => {
  test("global fixtures provide a person and a credit card", async ({ request }) => {
    const [peopleResponse, cardsResponse] = await Promise.all([
      request.get("/api/people"),
      request.get("/api/credit-cards"),
    ]);

    expect(peopleResponse.ok()).toBe(true);
    expect(cardsResponse.ok()).toBe(true);

    const { people } = (await peopleResponse.json()) as { people: unknown[] };
    const { cards } = (await cardsResponse.json()) as { cards: unknown[] };
    expect(people.length).toBeGreaterThan(0);
    expect(cards.length).toBeGreaterThan(0);
  });

  test("people rejects a blank name", async ({ request }) => {
    const response = await request.post("/api/people", { data: { name: "   " } });

    expect(response.status()).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "name is required" });
  });

  test("credit cards need only a name: closing and due days are optional", async ({ request }) => {
    const response = await request.post("/api/credit-cards", {
      data: { name: `Contract test card ${Date.now()}` },
    });

    expect(response.status()).toBe(201);
    const card = (await response.json()) as {
      id: string;
      closureDay: number | null;
      dueDayOfMonth: number | null;
    };
    try {
      expect(card).toMatchObject({ closureDay: null, dueDayOfMonth: null });
    } finally {
      await request.delete(`/api/credit-cards/${card.id}`);
    }
  });

  test("card purchases bill on the month the user picks, which is required", async ({
    request,
  }) => {
    const { people } = (await (await request.get("/api/people")).json()) as {
      people: { id: string }[];
    };
    const cardResponse = await request.post("/api/credit-cards", {
      data: {
        name: `Bill contract card ${Date.now()}`,
        dueDayOfMonth: 5,
      },
    });
    expect(cardResponse.status()).toBe(201);
    const card = (await cardResponse.json()) as { id: string };
    const description = `Bill contract ${Date.now()}`;
    const purchase = {
      personId: people[0].id,
      creditCardId: card.id,
      totalAmount: 200,
      numberOfInstallments: 2,
      purchaseDate: "2030-10-20",
      description,
    };
    let purchaseId: string | undefined;

    try {
      const missingBill = await request.post("/api/installments", { data: purchase });
      expect(missingBill.status()).toBe(400);
      await expect(missingBill.json()).resolves.toEqual({
        error: "Billing month is required",
      });

      const created = await request.post("/api/installments", {
        data: { ...purchase, billingMonth: "2030-12" },
      });
      expect(created.status()).toBe(201);
      purchaseId = ((await created.json()) as { id: string }).id;

      const billFor = async (year: number, month: number) =>
        JSON.stringify(
          await (await request.get(`/api/credit-cards/bill?year=${year}&month=${month}`)).json(),
        );
      expect(await billFor(2030, 10)).not.toContain(description);
      expect(await billFor(2030, 12)).toContain(description);
      expect(await billFor(2031, 1)).toContain(description);
    } finally {
      if (purchaseId) await request.delete(`/api/credit-card-purchases/${purchaseId}`);
      await request.delete(`/api/credit-cards/${card.id}`);
    }
  });

  test("the Shortcuts webhook never accepts a request without the token", async ({ request }) => {
    const response = await request.post("/api/webhooks/shortcuts/transaction", {
      data: { amount: "12,50", merchant: "Contract test", date: "2026-11-16" },
    });

    expect(response.status()).toBe(401);
  });

  test("pending transactions list the purchases waiting for review", async ({ request }) => {
    const response = await request.get("/api/pending-transactions");

    expect(response.status()).toBe(200);
    const { pending } = (await response.json()) as { pending: unknown[] };
    expect(Array.isArray(pending)).toBe(true);
  });

  test("confirming a pending transaction validates the body and the id", async ({ request }) => {
    const invalid = await request.post("/api/pending-transactions/unknown-id/confirm", {
      data: { creditCardId: null },
    });
    expect(invalid.status()).toBe(400);

    const unknown = await request.post("/api/pending-transactions/unknown-id/confirm", {
      data: { categoryId: null, creditCardId: null },
    });
    expect(unknown.status()).toBe(404);
  });

  test("discarding an unknown pending transaction is a 404", async ({ request }) => {
    const response = await request.post("/api/pending-transactions/unknown-id/discard");

    expect(response.status()).toBe(404);
  });
});
