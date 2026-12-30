/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { DatePicker } from "@/components/ui/date-picker";

function openPicker(props: Partial<React.ComponentProps<typeof DatePicker>> = {}) {
  const onChange = jest.fn();
  render(<DatePicker value="2026-12-29" onChange={onChange} ariaLabel="Data" {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Data" }));
  return { onChange };
}

async function lastYearOffered() {
  const [, yearSelect] = await screen.findAllByRole("combobox");
  return within(yearSelect).getAllByRole("option").at(-1)?.textContent;
}

describe("DatePicker", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 29, 12), doNotFake: ["setTimeout"] });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("offers years up to two years ahead by default", async () => {
    openPicker();
    expect(await lastYearOffered()).toBe("2028");
  });

  it("picks a date in the next year", async () => {
    const { onChange } = openPicker();
    const [, yearSelect] = await screen.findAllByRole("combobox");
    fireEvent.change(yearSelect, { target: { value: "2027" } });
    const day = within(screen.getByRole("grid")).getAllByText("15")[0];
    fireEvent.click(day);
    expect(onChange).toHaveBeenCalledWith("2027-12-15");
  });

  it("moves from December to January of the next year", async () => {
    const { onChange } = openPicker();
    await screen.findByRole("grid");
    fireEvent.click(screen.getByRole("button", { name: /next month/i }));
    fireEvent.click(within(screen.getByRole("grid")).getByText("15"));
    expect(onChange).toHaveBeenCalledWith("2027-01-15");
  });

  it("respects an explicit endMonth", async () => {
    openPicker({ endMonth: new Date(2029, 11) });
    expect(await lastYearOffered()).toBe("2029");
  });
});
