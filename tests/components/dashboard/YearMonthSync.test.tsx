/**
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { YearNav } from "@/components/dashboard/YearNav";
import { MonthNav } from "@/components/monthly-view/MonthNav";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  push.mockClear();
  window.history.replaceState(null, "", "/dashboard?annualYear=2026&monthYear=2026&monthMonth=5");
});

const pushedParams = () => new URL(push.mock.calls[0][0], "http://x").searchParams;

describe("YearNav", () => {
  it("moves the month section to the same year, keeping the month", async () => {
    render(<YearNav year={2026} />);
    await userEvent.click(screen.getByRole("button", { name: "Ano anterior" }));
    expect(pushedParams().get("annualYear")).toBe("2025");
    expect(pushedParams().get("monthYear")).toBe("2025");
    expect(pushedParams().get("monthMonth")).toBe("5");
  });
});

describe("MonthNav with a linked year", () => {
  it("moves the year when the month crosses into the next year", async () => {
    render(<MonthNav year={2026} month={12} paramPrefix="month" linkedYearParam="annualYear" />);
    await userEvent.click(screen.getByRole("button", { name: "Próximo mês" }));
    expect(pushedParams().get("monthYear")).toBe("2027");
    expect(pushedParams().get("monthMonth")).toBe("1");
    expect(pushedParams().get("annualYear")).toBe("2027");
  });

  it("leaves other params alone without a linked year", async () => {
    render(<MonthNav year={2026} month={12} paramPrefix="month" />);
    await userEvent.click(screen.getByRole("button", { name: "Próximo mês" }));
    expect(pushedParams().get("annualYear")).toBe("2026");
  });
});
