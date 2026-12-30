/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { LoyaltyPageClient } from "@/components/loyalty/LoyaltyPageClient";
import type { LoyaltyOverviewData } from "@/components/loyalty/loyaltyOverview.types";

jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: jest.fn() }) }));
jest.mock("@/lib/scroll-lock", () => ({ lockBodyScroll: () => () => {} }));

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false }) as unknown as typeof fetch;
});

const plain = (el: HTMLElement) => el.textContent?.replace(/\u00a0/g, " ");

const base = {
  referenceMinPer1kBrl: null,
  referenceMaxPer1kBrl: null,
  currentLotsPoints: 0,
  currentLotsCostBrl: 0,
  avgRedeemValuePer1k: null,
};

const overview: LoyaltyOverviewData = {
  year: 2026,
  month: 12,
  usdBrlRate: 5.5,
  estimatedTotal: 3412,
  programs: [
    {
      ...base,
      id: "smiles",
      name: "Smiles",
      type: "AIRLINE",
      color: "#b45309",
      balance: 112450,
      estimatedThisMonth: 3412,
    },
    {
      ...base,
      id: "livelo",
      name: "Livelo",
      type: "BANK",
      color: "#a3216f",
      balance: 48320,
      estimatedThisMonth: 0,
    },
  ],
  cardAccrual: [
    {
      cardId: "nu",
      cardName: "Nubank Ultravioleta",
      programId: "smiles",
      pointsPerDollar: 1,
      spendBrl: 18766,
      points: 3412,
    },
  ],
  expiry: { programId: "livelo", date: "2027-03-31T00:00:00.000Z", points: 8000 },
  recent: [
    {
      id: "r1",
      kind: "REDEEM",
      programId: "smiles",
      description: "São Paulo → Lisboa",
      date: "2026-03-10T00:00:00.000Z",
      points: -68000,
    },
    {
      id: "t1",
      kind: "TRANSFER",
      fromProgramId: "livelo",
      toProgramId: "smiles",
      description: null,
      date: "2026-09-12T00:00:00.000Z",
      points: 20000,
    },
  ],
  transfers: [
    {
      id: "t1",
      fromProgramId: "livelo",
      toProgramId: "smiles",
      pointsSent: 20000,
      pointsReceived: 36000,
      transferDate: "2026-09-12T00:00:00.000Z",
      description: "Promo setembro",
    },
  ],
};

describe("LoyaltyPageClient", () => {
  it("summarizes the month in the header", () => {
    render(<LoyaltyPageClient overview={overview} />);
    expect(screen.getByRole("heading", { name: "Milhas", level: 1 })).toBeTruthy();
    expect(plain(screen.getByText(/Dezembro 2026/))).toBe(
      "Dezembro 2026 · 3.412 pontos estimados no mês",
    );
  });

  it("shows one tile per program linking to its page, with miles for airlines", () => {
    render(<LoyaltyPageClient overview={overview} />);
    const smiles = screen.getByRole("link", { name: /Smiles/ });
    expect(smiles.getAttribute("href")).toBe("/loyalty/smiles");
    expect(plain(smiles)).toContain("112.450milhas");
    expect(plain(smiles)).toContain("+ 3.412 este mês");
    expect(plain(screen.getByRole("link", { name: /Livelo/ }))).toContain("48.320pontos");
  });

  it("lists each linked card's estimated points with the dollar rate", () => {
    render(<LoyaltyPageClient overview={overview} />);
    const row = screen.getByRole("row", { name: /Nubank Ultravioleta/ });
    expect(plain(row)).toContain("1,0");
    expect(plain(row)).toContain("+ 3.412");
    expect(plain(screen.getByText(/Cotação US\$/))).toBe("Cotação US$ 5,50");
  });

  it("warns about the next expiry and lists recent redemptions", () => {
    render(<LoyaltyPageClient overview={overview} />);
    const warning = screen.getByRole("region", { name: "Pontos a vencer" });
    expect(plain(warning)).toContain("8.000 pontos Livelo vencem em 31 mar 2027");
    expect(screen.getByText("São Paulo → Lisboa")).toBeTruthy();
    expect(plain(screen.getByText("Livelo → Smiles · set 2026"))).toBeTruthy();
  });

  it("explains how to get estimates when no card is linked", () => {
    render(<LoyaltyPageClient overview={{ ...overview, cardAccrual: [], estimatedTotal: 0 }} />);
    expect(screen.queryByRole("heading", { name: "Acúmulo por cartão" })).toBeNull();
    expect(screen.getByText(/Vincule um programa/)).toBeTruthy();
  });

  it("opens the transfer panel with shortcuts and a before/after summary", () => {
    render(<LoyaltyPageClient overview={overview} />);
    fireEvent.click(screen.getByRole("button", { name: "Transferir pontos" }));

    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Tudo/ }));
    fireEvent.change(within(dialog).getByLabelText("Bônus (%)"), { target: { value: "50" } });

    const summary = within(dialog).getByRole("region", { name: "Resumo" });
    expect(plain(summary)).toContain("Smiles depois0");
    expect(plain(summary)).toContain("Livelo depois216.995");
  });

  it("lists the transfer history with the bonus and the points received", () => {
    render(<LoyaltyPageClient overview={overview} />);
    const row = screen.getByRole("row", { name: /Livelo.*Smiles/ });
    expect(plain(row)).toContain("20.000");
    expect(plain(row)).toContain("80%");
    expect(plain(row)).toContain("+ 36.000");
    expect(plain(row)).toContain("Promo setembro");
  });

  it("pages the transfer history ten at a time", () => {
    const transfers = Array.from({ length: 12 }, (_, i) => ({
      id: `t${i}`,
      fromProgramId: "livelo",
      toProgramId: "smiles",
      pointsSent: 1000,
      pointsReceived: 1000,
      transferDate: "2026-09-12T00:00:00.000Z",
      description: `Transferência ${i + 1}`,
    }));
    render(<LoyaltyPageClient overview={{ ...overview, transfers }} />);
    expect(screen.getByText("Transferência 10")).toBeTruthy();
    expect(screen.queryByText("Transferência 11")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Próximo →" }));
    expect(screen.getByText("Transferência 11")).toBeTruthy();
  });
});
