import {
  type BulkRow,
  cardIdOf,
  countPatch,
  createEmptyRow,
  duplicateRow,
  effectiveBillingMonth,
  installmentPatch,
  isBlankRow,
  methodPatch,
  methodValue,
  paymentPatch,
  totalPatch,
  validateBillingMonth,
  validateRow,
  withDefaults,
} from "@/components/transactions/bulk-add/types";

const DEFAULTS = { personId: "person-1", date: "2026-08-17", payment: "PIX" };

function validRow(patch: Partial<BulkRow> = {}): BulkRow {
  return { ...createEmptyRow(DEFAULTS), amount: "100,00", ...patch };
}

describe("createEmptyRow", () => {
  it("starts from the defaults as a single-installment expense", () => {
    const row = createEmptyRow({ ...DEFAULTS, payment: "card:card-1" });

    expect(row).toMatchObject({
      type: "expense",
      personId: "person-1",
      date: "2026-08-17",
      payment: "card:card-1",
      numberOfInstallments: "1",
      billingMonth: "",
      status: "pending",
    });
    expect(row.clientId).toBeTruthy();
  });
});

describe("cardIdOf", () => {
  it("reads the card from a card payment on an expense", () => {
    expect(cardIdOf(validRow({ payment: "card:card-1" }))).toBe("card-1");
  });

  it("is null for other payment methods and for incomes", () => {
    expect(cardIdOf(validRow({ payment: "PIX" }))).toBeNull();
    expect(cardIdOf(validRow({ type: "income", payment: "card:card-1" }))).toBeNull();
  });
});

describe("validateRow", () => {
  it.each([
    ["missing person", { personId: "" }, "Selecione a pessoa."],
    ["missing amount", { amount: "" }, "Informe um valor válido."],
    ["zero amount", { amount: "0" }, "Informe um valor válido."],
    ["missing date", { date: "" }, "Informe a data."],
  ])("rejects %s", (_name, patch, expected) => {
    expect(validateRow(validRow(patch))).toBe(expected);
  });

  it("accepts a complete expense and a complete income", () => {
    expect(validateRow(validRow())).toBeNull();
    expect(validateRow(validRow({ type: "income" }))).toBeNull();
  });

  it("uses the bill suggested by the card's closing day", () => {
    const row = validRow({ payment: "card:card-1", date: "2026-08-17" });
    expect(validateRow(row, { "card-1": 10 })).toBeNull();
  });

  it("asks for the bill on a card without a closing day", () => {
    const row = validRow({ payment: "card:card-1" });
    expect(validateRow(row)).toBe("Informe a fatura (mês).");
    expect(validateRow({ ...row, billingMonth: "2026-09" })).toBeNull();
  });

  it("ignores card fields on an income", () => {
    const row = validRow({ type: "income", payment: "card:card-2" });
    expect(validateRow(row)).toBeNull();
  });
});

describe("effectiveBillingMonth", () => {
  it("is the picked bill, else the one suggested from the closing day", () => {
    const row = validRow({ payment: "card:card-1", date: "2026-08-17" });
    expect(effectiveBillingMonth(row, 10)).toBe("2026-09");
    expect(effectiveBillingMonth(row, 20)).toBe("2026-08");
    expect(effectiveBillingMonth({ ...row, billingMonth: "2026-12" }, 10)).toBe("2026-12");
    expect(effectiveBillingMonth(row, null)).toBe("");
  });
});

describe("validateBillingMonth", () => {
  it("requires a month", () => {
    expect(validateBillingMonth("")).toBe("Informe a fatura (mês).");
  });

  it("rejects a malformed month", () => {
    expect(validateBillingMonth("2026-13")).toBe("Fatura inválida.");
  });
});

describe("isBlankRow", () => {
  it("is blank until an amount, description or category is entered", () => {
    const empty = createEmptyRow(DEFAULTS);
    expect(isBlankRow(empty)).toBe(true);
    expect(isBlankRow(validRow())).toBe(false);
    expect(isBlankRow({ ...empty, description: "Mercado" })).toBe(false);
    expect(isBlankRow({ ...empty, categoryId: "c1" })).toBe(false);
    expect(isBlankRow({ ...empty, installmentAmount: "10,00" })).toBe(false);
  });

  it("does not count a changed type, payment or date as input", () => {
    const row = { ...createEmptyRow(DEFAULTS), type: "income" as const, payment: "BOLETO" };
    expect(isBlankRow({ ...row, date: "2026-08-20" })).toBe(true);
  });
});

describe("paymentPatch", () => {
  it("drops installments and the bill when leaving a card", () => {
    const row = validRow({
      payment: "card:card-1",
      ...countPatch(validRow(), "3"),
      billingMonth: "2026-09",
    });

    expect(paymentPatch(row, "PIX")).toEqual({
      payment: "PIX",
      ...totalPatch({ ...row, numberOfInstallments: "1" }, row.amount),
      billingMonth: "",
      splits: null,
    });
  });

  it("clears the bill when switching to another card", () => {
    const row = validRow({ payment: "card:card-1", billingMonth: "2026-09" });
    expect(paymentPatch(row, "card:card-2")).toEqual({ payment: "card:card-2", billingMonth: "" });
  });
});

describe("amount patches", () => {
  it("keeps the total and the installment amount in step", () => {
    const row = validRow({ amount: "", numberOfInstallments: "3" });
    expect(totalPatch(row, "90,00")).toMatchObject({ amount: "90,00", installmentAmount: "30,00" });
    expect(installmentPatch(row, "25,00")).toMatchObject({ amount: "75,00" });
    expect(countPatch(validRow({ amount: "100,00" }), "4")).toMatchObject({
      installmentAmount: "25,00",
      numberOfInstallments: "4",
    });
  });
});

describe("duplicateRow", () => {
  it("copies everything but the amount and the save status", () => {
    const row = validRow({
      type: "expense",
      payment: "card:card-2",
      categoryId: "c1",
      description: "Uber",
      numberOfInstallments: "2",
      billingMonth: "2026-09",
      status: "error",
      error: "x",
    });
    const copy = duplicateRow(row);

    expect(copy).toMatchObject({
      payment: "card:card-2",
      personId: "person-1",
      categoryId: "c1",
      description: "Uber",
      numberOfInstallments: "2",
      billingMonth: "2026-09",
      amount: "",
      installmentAmount: "",
      status: "pending",
    });
    expect(copy.error).toBeUndefined();
    expect(copy.clientId).not.toBe(row.clientId);
  });
});

describe("withDefaults", () => {
  it("applies new defaults to a blank row", () => {
    const row = createEmptyRow(DEFAULTS);
    expect(withDefaults(row, { personId: "person-2", payment: "card:card-1" })).toMatchObject({
      personId: "person-2",
      payment: "card:card-1",
    });
  });

  it("leaves a row with input alone", () => {
    const row = validRow();
    expect(withDefaults(row, { personId: "person-2" })).toBe(row);
  });
});

describe("methodValue / methodPatch", () => {
  it("shows an expense's payment and an income's source", () => {
    expect(methodValue(validRow({ payment: "BOLETO" }))).toBe("BOLETO");
    expect(methodValue(validRow({ type: "income", source: "RENTAL" }))).toBe("income:RENTAL");
  });

  it("turns the row into an income, dropping installments and the bill", () => {
    const row = validRow({
      payment: "card:card-1",
      ...countPatch(validRow(), "3"),
      billingMonth: "2026-09",
    });

    expect(methodPatch(row, "income:FREELANCE")).toMatchObject({
      type: "income",
      source: "FREELANCE",
      numberOfInstallments: "1",
      billingMonth: "",
    });
  });

  it("turns an income back into an expense with the chosen payment", () => {
    const row = validRow({ type: "income" });

    expect(methodPatch(row, "card:card-1")).toMatchObject({
      type: "expense",
      payment: "card:card-1",
    });
  });
});

describe("split rows", () => {
  const halves = [
    { personId: "person-1", amount: "50,00", edited: false },
    { personId: "person-2", amount: "50,00", edited: false },
  ];
  const splitRow = () =>
    validRow({ payment: "card:card-1", billingMonth: "2026-09", splits: halves });

  it("is not split until asked", () => {
    expect(createEmptyRow(DEFAULTS).splits).toBeNull();
  });

  it("shares again when the total changes by any of the amount fields", () => {
    const amounts = (patch: Partial<BulkRow>) => patch.splits?.map((s) => s.amount);

    expect(amounts(totalPatch(splitRow(), "80,00"))).toEqual(["40,00", "40,00"]);
    expect(
      amounts(installmentPatch({ ...splitRow(), numberOfInstallments: "3" }, "20,00")),
    ).toEqual(["30,00", "30,00"]);
    const byInstallment = { ...splitRow(), ...installmentPatch(splitRow(), "100,00") };
    expect(amounts(countPatch(byInstallment, "2"))).toEqual(["100,00", "100,00"]);
  });

  it("keeps the split on another card and drops it outside a card", () => {
    expect(paymentPatch(splitRow(), "card:card-2").splits).toBeUndefined();
    expect(paymentPatch(splitRow(), "PIX").splits).toBeNull();
    expect(methodPatch(splitRow(), "income:SALARY").splits).toBeNull();
  });

  it("copies the people but not their shares", () => {
    expect(duplicateRow(splitRow()).splits).toEqual([
      { personId: "person-1", amount: "0,00", edited: false },
      { personId: "person-2", amount: "0,00", edited: false },
    ]);
  });

  it("validates the shares instead of the row's person", () => {
    expect(validateRow({ ...splitRow(), personId: "" })).toBeNull();
    expect(validateRow({ ...splitRow(), splits: [halves[0]] })).toBe(
      "Selecione ao menos 2 pessoas para dividir.",
    );
  });
});
