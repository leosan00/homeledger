import { type BillRowLike, filterAndSortBillRows } from "@/components/credit-cards/billRows";

const rows: BillRowLike[] = [
  { key: "a", description: "Padaria São João", dateIso: "2026-11-23T00:00:00.000Z", value: 30.65 },
  { key: "b", description: "Combustível", dateIso: "2026-11-21T00:00:00.000Z", value: 120 },
  { key: "c", description: "Estorno padaria", dateIso: "2026-11-25T00:00:00.000Z", value: -10 },
  { key: "d", description: "Sapatilha", dateIso: "2026-10-05T00:00:00.000Z", value: 35 },
];

const keys = (list: BillRowLike[]) => list.map((r) => r.key);
const base = { search: "", date: "", sortKey: "date" as const, sortDir: "desc" as const };

describe("filterAndSortBillRows", () => {
  it("sorts by date, newest first by default", () => {
    expect(keys(filterAndSortBillRows(rows, base))).toEqual(["c", "a", "b", "d"]);
  });

  it("sorts by date ascending", () => {
    expect(keys(filterAndSortBillRows(rows, { ...base, sortDir: "asc" }))).toEqual([
      "d",
      "b",
      "a",
      "c",
    ]);
  });

  it("sorts by amount, refunds counting as negative", () => {
    const sorted = filterAndSortBillRows(rows, { ...base, sortKey: "amount", sortDir: "desc" });
    expect(keys(sorted)).toEqual(["b", "d", "a", "c"]);
  });

  it("finds the description ignoring case and accents", () => {
    expect(keys(filterAndSortBillRows(rows, { ...base, search: "COMBUSTIVEL" }))).toEqual(["b"]);
    expect(keys(filterAndSortBillRows(rows, { ...base, search: "padaria" }))).toEqual(["c", "a"]);
  });

  it("keeps only the purchases of the chosen day", () => {
    expect(keys(filterAndSortBillRows(rows, { ...base, date: "2026-11-21" }))).toEqual(["b"]);
  });

  it("combines the search and the day", () => {
    const found = filterAndSortBillRows(rows, { ...base, search: "padaria", date: "2026-11-23" });
    expect(keys(found)).toEqual(["a"]);
  });
});
