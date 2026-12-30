import { formatDatePtBR } from "@/lib/format-date";
import type { BillEntry } from "./BillView.types";

const HEADER = ["Data", "Descrição", "Parcela", "Categoria", "Pessoa", "Valor"];

function cell(value: string): string {
  return /[;"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function amount(value: number): string {
  return value.toFixed(2).replace(".", ",");
}

/**
 * One card's bill as CSV for spreadsheets set to Portuguese: semicolons, decimal commas and a
 * BOM so Excel reads the accents. Installments, then refunds (negative), then the total.
 */
export function buildBillCsv(
  entry: BillEntry,
  personMap: Map<string, string>,
  categoryMap: Map<string, string>,
): string {
  const category = (id: string | null) => (id ? (categoryMap.get(id) ?? "") : "");
  const rows: string[][] = [HEADER];
  for (const inst of entry.installments) {
    rows.push([
      formatDatePtBR(inst.purchaseDate),
      inst.purchaseDescription,
      `${inst.installmentNumber}/${inst.numberOfInstallments}`,
      category(inst.categoryId),
      personMap.get(inst.personId) ?? "",
      amount(inst.amount),
    ]);
  }
  for (const refund of entry.refunds) {
    rows.push([
      formatDatePtBR(refund.refundDate),
      refund.description || "Estorno",
      "Estorno",
      category(refund.categoryId),
      personMap.get(refund.personId) ?? "",
      amount(-refund.amount),
    ]);
  }
  rows.push(["", "Total da fatura", "", "", "", amount(entry.total)]);
  return `\uFEFF${rows.map((r) => r.map(cell).join(";")).join("\r\n")}`;
}

/** "fatura-itau-azul-infinite-2027-01.csv" */
export function billCsvFileName(cardName: string, year: number, month: number): string {
  const slug = cardName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `fatura-${slug}-${year}-${String(month).padStart(2, "0")}.csv`;
}

/** Saves the CSV through a temporary link. */
export function downloadCsv(fileName: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
