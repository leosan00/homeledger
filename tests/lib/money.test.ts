import { formatBRL, formatSignedBRL, formatThousands } from "@/lib/money";

// Intl output uses a non-breaking space between "R$" and the number.
const normalize = (s: string) => s.replace(/ /g, " ");

describe("formatBRL", () => {
  it("formats a value as Brazilian reais", () => {
    expect(normalize(formatBRL(1234.5))).toBe("R$ 1.234,50");
  });
});

describe("formatSignedBRL", () => {
  it("prefixes income with a plus sign", () => {
    expect(normalize(formatSignedBRL(18420, "income"))).toBe("+ R$ 18.420,00");
  });

  it("prefixes expenses with a minus sign, whatever the stored sign", () => {
    expect(normalize(formatSignedBRL(89.9, "expense"))).toBe("− R$ 89,90");
    expect(normalize(formatSignedBRL(-89.9, "expense"))).toBe("− R$ 89,90");
  });

  it("signs a balance by its own value", () => {
    expect(normalize(formatSignedBRL(-150, "balance"))).toBe("− R$ 150,00");
    expect(normalize(formatSignedBRL(150, "balance"))).toBe("R$ 150,00");
  });
});

describe("formatThousands", () => {
  it("shows values in thousands with one decimal", () => {
    expect(formatThousands(5482.54)).toBe("5,5");
    expect(formatThousands(-1200)).toBe("−1,2");
  });
});
