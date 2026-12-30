import type { BillEntry } from "@/components/credit-cards/BillView.types";
import { billCsvFileName, buildBillCsv } from "@/components/credit-cards/billCsv";

const entry: BillEntry = {
  card: {
    id: "card-1",
    name: "Nubank Ultravioleta",
    closureDay: 28,
    dueDayOfMonth: 5,
  },
  dueDayOfMonth: 5,
  installments: [
    {
      id: "i1",
      creditCardPurchaseId: "p1",
      installmentNumber: 3,
      amount: 1499,
      dueYear: 2027,
      dueMonth: 1,
      isPaid: false,
      purchaseDescription: 'Geladeira "Frost"; 450L',
      personId: "ana",
      categoryId: "casa",
      numberOfInstallments: 10,
      purchaseDate: "2026-10-18T00:00:00.000Z",
    },
    {
      id: "i2",
      creditCardPurchaseId: "p2",
      installmentNumber: 1,
      amount: 32.9,
      dueYear: 2027,
      dueMonth: 1,
      isPaid: false,
      purchaseDescription: "Uber",
      personId: "felipe",
      categoryId: null,
      numberOfInstallments: 1,
      purchaseDate: "2026-12-19T00:00:00.000Z",
    },
  ],
  refunds: [
    {
      id: "r1",
      creditCardId: "card-1",
      personId: "ana",
      description: "Estorno Amazon",
      amount: 50,
      refundDate: "2026-12-20T00:00:00.000Z",
      categoryId: null,
    },
  ],
  total: 1481.9,
};

const people = new Map([
  ["ana", "Ana"],
  ["felipe", "Felipe"],
]);
const categories = new Map([["casa", "Casa"]]);

describe("buildBillCsv", () => {
  it("writes a semicolon CSV with a BOM, Brazilian dates and decimal commas", () => {
    const lines = buildBillCsv(entry, people, categories).split("\r\n");
    expect(lines[0]).toBe("\uFEFFData;Descrição;Parcela;Categoria;Pessoa;Valor");
    expect(lines[1]).toBe('18/10/2026;"Geladeira ""Frost""; 450L";3/10;Casa;Ana;1499,00');
    expect(lines[2]).toBe("19/12/2026;Uber;1/1;;Felipe;32,90");
  });

  it("lists refunds as negative amounts and ends with the total", () => {
    const lines = buildBillCsv(entry, people, categories).split("\r\n");
    expect(lines[3]).toBe("20/12/2026;Estorno Amazon;Estorno;;Ana;-50,00");
    expect(lines[4]).toBe(";Total da fatura;;;;1481,90");
  });
});

describe("billCsvFileName", () => {
  it("slugs the card name and adds the bill month", () => {
    expect(billCsvFileName("Itaú Azul Infinite", 2027, 1)).toBe(
      "fatura-itau-azul-infinite-2027-01.csv",
    );
  });
});
