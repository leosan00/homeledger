/** Ways to pay an expense that is not a card purchase. Cards are listed by name, from the API. */
export const PAYMENT_METHODS = [
  { value: "PIX", label: "PIX" },
  { value: "CASH", label: "Dinheiro" },
  { value: "DEBIT_CARD", label: "Cartão de débito" },
  { value: "ACCOUNT_DEBIT", label: "Débito em conta" },
  { value: "BANK_TRANSFER", label: "Transferência" },
  { value: "BOLETO", label: "Boleto" },
];

/** A "Pagamento / Fonte" value that makes the row an income: `income:<source>`. */
export const INCOME_PREFIX = "income:";

export const INCOME_SOURCES = [
  { value: "SALARY", label: "Salário" },
  { value: "FREELANCE", label: "Freelance" },
  { value: "RENTAL", label: "Aluguel" },
  { value: "INVESTMENT", label: "Investimento" },
  { value: "OTHER", label: "Outro" },
];
