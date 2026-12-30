import {
  createInstallmentPurchase,
  createInstallments,
  createSplitInstallmentPurchase,
  transactionMonthOf,
} from "../../../src/domain/services/InstallmentPurchase";

describe("transactionMonthOf", () => {
  it("places installment 1 in the purchase month", () => {
    expect(transactionMonthOf(new Date("2026-11-20"), 1)).toEqual({ year: 2026, month: 11 });
  });

  it("advances one month per installment, across the year boundary", () => {
    expect(transactionMonthOf(new Date("2026-11-20"), 3)).toEqual({ year: 2027, month: 1 });
  });
});

const basePurchase = {
  personId: "person-1",
  totalAmount: 1200,
  numberOfInstallments: 12,
  purchaseDate: new Date("2026-01-15"),
  description: "TV",
  categoryId: null,
  creditCardId: "card-1",
  firstDue: { year: 2026, month: 1 },
};

describe("InstallmentPurchase service", () => {
  describe("createInstallments", () => {
    it("creates the correct number of installments", () => {
      const installments = createInstallments(basePurchase);

      expect(installments).toHaveLength(12);
    });

    it("each installment amount equals totalAmount divided by numberOfInstallments", () => {
      const installments = createInstallments(basePurchase);

      for (const inst of installments) {
        expect(inst.amount).toBe(100);
      }
    });

    it("first installment is due in the same month as the purchase", () => {
      const installments = createInstallments(basePurchase);

      expect(installments[0].dueYear).toBe(2026);
      expect(installments[0].dueMonth).toBe(1);
    });

    it("installments are numbered sequentially starting at 1", () => {
      const installments = createInstallments(basePurchase);

      installments.forEach((inst, index) => {
        expect(inst.installmentNumber).toBe(index + 1);
      });
    });

    it("due months advance correctly across the year", () => {
      const installments = createInstallments(basePurchase);

      expect(installments[0].dueMonth).toBe(1);
      expect(installments[5].dueMonth).toBe(6);
      expect(installments[11].dueMonth).toBe(12);
    });

    it("handles month rollover into next year", () => {
      const purchase = {
        ...basePurchase,
        purchaseDate: new Date("2026-11-01"),
        numberOfInstallments: 3,
        firstDue: { year: 2026, month: 11 },
      };

      const installments = createInstallments(purchase);

      expect(installments[0].dueYear).toBe(2026);
      expect(installments[0].dueMonth).toBe(11);
      expect(installments[1].dueYear).toBe(2026);
      expect(installments[1].dueMonth).toBe(12);
      expect(installments[2].dueYear).toBe(2027);
      expect(installments[2].dueMonth).toBe(1);
    });

    it("single installment purchase creates one installment for purchase month", () => {
      const purchase = { ...basePurchase, totalAmount: 500, numberOfInstallments: 1 };

      const installments = createInstallments(purchase);

      expect(installments).toHaveLength(1);
      expect(installments[0].amount).toBe(500);
      expect(installments[0].dueMonth).toBe(1);
    });

    it("all installments are linked to the same personId via the purchase", () => {
      const installments = createInstallments(basePurchase);

      for (const inst of installments) {
        expect(inst.personId).toBe("person-1");
      }
    });

    it("all installments start as not paid", () => {
      const installments = createInstallments(basePurchase);

      for (const inst of installments) {
        expect(inst.isPaid).toBe(false);
      }
    });

    it("throws when personId is missing", () => {
      expect(() => createInstallments({ ...basePurchase, personId: "" })).toThrow(
        "Person is required",
      );
    });

    it("throws when totalAmount is zero", () => {
      expect(() => createInstallments({ ...basePurchase, totalAmount: 0 })).toThrow(
        "Amount must be positive",
      );
    });

    it("throws when totalAmount is negative", () => {
      expect(() => createInstallments({ ...basePurchase, totalAmount: -100 })).toThrow(
        "Amount must be positive",
      );
    });

    it("throws when numberOfInstallments is less than 1", () => {
      expect(() => createInstallments({ ...basePurchase, numberOfInstallments: 0 })).toThrow(
        "Number of installments must be at least 1",
      );
    });

    it("allows categoryId to be null (optional)", () => {
      const installments = createInstallments({ ...basePurchase, categoryId: null });

      expect(installments[0].categoryId).toBeNull();
    });

    it("passes categoryId to all installments when provided", () => {
      const installments = createInstallments({ ...basePurchase, categoryId: "cat-electronics" });

      for (const inst of installments) {
        expect(inst.categoryId).toBe("cat-electronics");
      }
    });

    it("does not require workspace_id", () => {
      const installments = createInstallments(basePurchase);

      for (const inst of installments) {
        expect(inst).not.toHaveProperty("workspaceId");
        expect(inst).not.toHaveProperty("workspace_id");
      }
    });

    it("first installment is due in the given firstDue month, not the purchase month", () => {
      const installments = createInstallments({
        ...basePurchase,
        purchaseDate: new Date("2026-01-15"),
        numberOfInstallments: 2,
        firstDue: { year: 2026, month: 3 },
      });

      expect(installments[0]).toMatchObject({ dueYear: 2026, dueMonth: 3 });
      expect(installments[1]).toMatchObject({ dueYear: 2026, dueMonth: 4 });
    });

    it("throws when firstDue month is out of range", () => {
      expect(() =>
        createInstallments({ ...basePurchase, firstDue: { year: 2026, month: 13 } }),
      ).toThrow("Billing month must be between 1 and 12");
      expect(() =>
        createInstallments({ ...basePurchase, firstDue: { year: 2026, month: 0 } }),
      ).toThrow("Billing month must be between 1 and 12");
    });

    it("first transactionMonth equals purchase month regardless of card rules", () => {
      const installments = createInstallments(basePurchase);

      expect(installments[0].transactionYear).toBe(2026);
      expect(installments[0].transactionMonth).toBe(1);
    });

    it("transactionMonth advances sequentially from purchase month, ignoring billing month", () => {
      const purchase = {
        ...basePurchase,
        purchaseDate: new Date("2026-06-20"),
        numberOfInstallments: 3,
        firstDue: { year: 2026, month: 7 },
      };
      const installments = createInstallments(purchase);

      // dueMonths are Jul, Aug, Sep; transactionMonths must be Jun, Jul, Aug
      expect(installments[0].transactionYear).toBe(2026);
      expect(installments[0].transactionMonth).toBe(6);
      expect(installments[1].transactionYear).toBe(2026);
      expect(installments[1].transactionMonth).toBe(7);
      expect(installments[2].transactionYear).toBe(2026);
      expect(installments[2].transactionMonth).toBe(8);
    });

    it("transactionMonth handles year rollover correctly", () => {
      const purchase = {
        ...basePurchase,
        purchaseDate: new Date("2026-11-01"),
        numberOfInstallments: 3,
      };
      const installments = createInstallments(purchase);

      expect(installments[0].transactionYear).toBe(2026);
      expect(installments[0].transactionMonth).toBe(11);
      expect(installments[1].transactionYear).toBe(2026);
      expect(installments[1].transactionMonth).toBe(12);
      expect(installments[2].transactionYear).toBe(2027);
      expect(installments[2].transactionMonth).toBe(1);
    });

    it("transactionMonth is independent of a two-month billing shift", () => {
      const purchase = {
        ...basePurchase,
        purchaseDate: new Date("2026-03-28"),
        firstDue: { year: 2026, month: 5 },
        numberOfInstallments: 2,
      };
      const installments = createInstallments(purchase);

      // dueMonths are May, Jun; transactionMonths must always be Mar, Apr
      expect(installments[0].transactionMonth).toBe(3);
      expect(installments[1].transactionMonth).toBe(4);
    });

    it("rounding difference goes to last installment so total amount is preserved", () => {
      const installments = createInstallments({
        ...basePurchase,
        totalAmount: 100,
        numberOfInstallments: 3,
      });

      expect(installments[0].amount).toBe(33.33);
      expect(installments[1].amount).toBe(33.33);
      expect(installments[2].amount).toBe(33.34);

      const total = installments.reduce((acc, inst) => acc + inst.amount, 0);
      expect(total).toBeCloseTo(100, 10);
    });
  });

  describe("createInstallmentPurchase", () => {
    const basePurchaseWithId = {
      id: "purchase-1",
      ...basePurchase,
    };

    it("returns a purchase draft and linked installments", () => {
      const result = createInstallmentPurchase(basePurchaseWithId);

      expect(result.purchase).toBeDefined();
      expect(result.installments).toBeDefined();
    });

    it("purchase draft contains the provided id and fields", () => {
      const result = createInstallmentPurchase(basePurchaseWithId);

      expect(result.purchase.id).toBe("purchase-1");
      expect(result.purchase.personId).toBe("person-1");
      expect(result.purchase.totalAmount).toBe(1200);
      expect(result.purchase.numberOfInstallments).toBe(12);
    });

    it("all installments are linked to the purchase via creditCardPurchaseId", () => {
      const result = createInstallmentPurchase(basePurchaseWithId);

      for (const inst of result.installments) {
        expect(inst.creditCardPurchaseId).toBe("purchase-1");
      }
    });

    it("all installments are linked to the same person", () => {
      const result = createInstallmentPurchase(basePurchaseWithId);

      for (const inst of result.installments) {
        expect(inst.personId).toBe("person-1");
      }
    });

    it("throws when numberOfInstallments is 0", () => {
      expect(() =>
        createInstallmentPurchase({ ...basePurchaseWithId, numberOfInstallments: 0 }),
      ).toThrow("Number of installments must be at least 1");
    });

    it("allows numberOfInstallments of 1", () => {
      expect(() =>
        createInstallmentPurchase({ ...basePurchaseWithId, numberOfInstallments: 1 }),
      ).not.toThrow();
    });

    it("throws when personId is missing", () => {
      expect(() => createInstallmentPurchase({ ...basePurchaseWithId, personId: "" })).toThrow(
        "Person is required",
      );
    });

    it("throws when totalAmount is not positive", () => {
      expect(() => createInstallmentPurchase({ ...basePurchaseWithId, totalAmount: 0 })).toThrow(
        "Amount must be positive",
      );
    });

    it("generates correct installment count", () => {
      const result = createInstallmentPurchase(basePurchaseWithId);

      expect(result.installments).toHaveLength(12);
    });

    it("each installment has sequential installment_number starting at 1", () => {
      const result = createInstallmentPurchase(basePurchaseWithId);

      result.installments.forEach((inst, index) => {
        expect(inst.installmentNumber).toBe(index + 1);
      });
    });

    it("each installment has due_month set correctly", () => {
      const result = createInstallmentPurchase({
        ...basePurchaseWithId,
        purchaseDate: new Date("2026-03-01"),
        firstDue: { year: 2026, month: 3 },
        numberOfInstallments: 3,
        totalAmount: 300,
      });

      expect(result.installments[0].dueMonth).toBe(3);
      expect(result.installments[1].dueMonth).toBe(4);
      expect(result.installments[2].dueMonth).toBe(5);
    });

    it("rounding difference is absorbed by last installment", () => {
      const result = createInstallmentPurchase({
        ...basePurchaseWithId,
        totalAmount: 100,
        numberOfInstallments: 3,
      });

      const total = result.installments.reduce((acc, inst) => acc + inst.amount, 0);
      expect(total).toBeCloseTo(100, 10);
      expect(result.installments[0].amount).toBe(33.33);
      expect(result.installments[2].amount).toBe(33.34);
    });
  });

  describe("createSplitInstallmentPurchase", () => {
    const basePurchaseWithId = {
      id: "purchase-1",
      totalAmount: 300,
      numberOfInstallments: 3,
      purchaseDate: new Date("2026-01-15"),
      description: "Groceries",
      categoryId: null,
      creditCardId: "card-1",
      firstDue: { year: 2026, month: 1 },
    };

    it("creates installments for every person, each summing to their own share", () => {
      const result = createSplitInstallmentPurchase({
        ...basePurchaseWithId,
        splits: [
          { personId: "ana", amount: 200 },
          { personId: "bob", amount: 100 },
        ],
      });

      const anaInstallments = result.installments.filter((i) => i.personId === "ana");
      const bobInstallments = result.installments.filter((i) => i.personId === "bob");
      expect(anaInstallments).toHaveLength(3);
      expect(bobInstallments).toHaveLength(3);
      expect(anaInstallments.reduce((sum, i) => sum + i.amount, 0)).toBeCloseTo(200, 10);
      expect(bobInstallments.reduce((sum, i) => sum + i.amount, 0)).toBeCloseTo(100, 10);
    });

    it("every installment is linked to the same creditCardPurchaseId", () => {
      const result = createSplitInstallmentPurchase({
        ...basePurchaseWithId,
        splits: [
          { personId: "ana", amount: 200 },
          { personId: "bob", amount: 100 },
        ],
      });

      for (const inst of result.installments) {
        expect(inst.creditCardPurchaseId).toBe("purchase-1");
      }
    });

    it("throws when fewer than 2 people are given", () => {
      expect(() =>
        createSplitInstallmentPurchase({
          ...basePurchaseWithId,
          splits: [{ personId: "ana", amount: 300 }],
        }),
      ).toThrow("A split purchase requires at least 2 people");
    });

    it("throws when split amounts do not sum to totalAmount", () => {
      expect(() =>
        createSplitInstallmentPurchase({
          ...basePurchaseWithId,
          splits: [
            { personId: "ana", amount: 200 },
            { personId: "bob", amount: 50 },
          ],
        }),
      ).toThrow("Split amounts must sum to the total amount");
    });

    it("throws when the same person appears twice", () => {
      expect(() =>
        createSplitInstallmentPurchase({
          ...basePurchaseWithId,
          splits: [
            { personId: "ana", amount: 200 },
            { personId: "ana", amount: 100 },
          ],
        }),
      ).toThrow("Each person can only appear once in a split");
    });

    it("throws when a split amount is not positive", () => {
      expect(() =>
        createSplitInstallmentPurchase({
          ...basePurchaseWithId,
          splits: [
            { personId: "ana", amount: 300 },
            { personId: "bob", amount: 0 },
          ],
        }),
      ).toThrow("Amount must be positive");
    });

    it("purchase draft totalAmount is the full amount, not one person's share", () => {
      const result = createSplitInstallmentPurchase({
        ...basePurchaseWithId,
        splits: [
          { personId: "ana", amount: 200 },
          { personId: "bob", amount: 100 },
        ],
      });

      expect(result.purchase.totalAmount).toBe(300);
    });

    it("does not assign the shared purchase to an arbitrary participant", () => {
      const result = createSplitInstallmentPurchase({
        ...basePurchaseWithId,
        splits: [
          { personId: "ana", amount: 200 },
          { personId: "bob", amount: 100 },
        ],
      });

      expect(result.purchase.personId).toBeNull();
    });
  });
});
