/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { FacetedFilter } from "@/components/ui/faceted-filter";

// cmdk observes its list element's size; jsdom has no ResizeObserver.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView = jest.fn();

const options = [
  { value: "food", label: "Mercado", count: 12 },
  { value: "health", label: "Saúde", count: 3 },
  { value: "home", label: "Casa", count: 1 },
];

function Harness({ initial = [] as string[], onChange = jest.fn() }) {
  const [selected, setSelected] = useState(initial);
  return (
    <FacetedFilter
      title="Categoria"
      options={options}
      selected={selected}
      onChange={(next) => {
        onChange(next);
        setSelected(next);
      }}
    />
  );
}

const trigger = () => screen.getByRole("button", { name: /Categoria/ });

async function open() {
  fireEvent.click(trigger());
  return screen.findByRole("listbox");
}

describe("FacetedFilter", () => {
  it("shows only its title while nothing is selected", () => {
    render(<Harness />);
    expect(trigger()).toHaveTextContent(/^Categoria$/);
  });

  it("lists every option with its count", async () => {
    render(<Harness />);
    const list = await open();
    const items = within(list).getAllByRole("option");
    expect(items.map((i) => i.textContent)).toEqual(["Mercado12", "Saúde3", "Casa1"]);
  });

  it("adds and removes values, keeping the popup open for more picks", async () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    const list = await open();
    fireEvent.click(within(list).getByRole("option", { name: /Mercado/ }));
    fireEvent.click(within(list).getByRole("option", { name: /Saúde/ }));
    expect(onChange).toHaveBeenLastCalledWith(["food", "health"]);
    fireEvent.click(within(list).getByRole("option", { name: /Mercado/ }));
    expect(onChange).toHaveBeenLastCalledWith(["health"]);
    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("marks selected options as checked", async () => {
    render(<Harness initial={["health"]} />);
    const list = await open();
    expect(within(list).getByRole("option", { name: /Saúde/ })).toHaveAttribute(
      "data-checked",
      "true",
    );
    expect(within(list).getByRole("option", { name: /Mercado/ })).toHaveAttribute(
      "data-checked",
      "false",
    );
  });

  it("names up to two selections in the trigger, then a count", () => {
    const { unmount } = render(<Harness initial={["food", "health"]} />);
    expect(trigger()).toHaveTextContent("Mercado");
    expect(trigger()).toHaveTextContent("Saúde");
    unmount();
    render(<Harness initial={["food", "health", "home"]} />);
    expect(trigger()).toHaveTextContent("3 selecionados");
  });

  it("clears every value from the popup", async () => {
    const onChange = jest.fn();
    render(<Harness initial={["food", "home"]} onChange={onChange} />);
    const list = await open();
    fireEvent.click(within(list).getByRole("option", { name: "Limpar filtro" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("narrows the options as you type", async () => {
    render(<Harness />);
    const list = await open();
    fireEvent.change(screen.getByPlaceholderText("Categoria"), { target: { value: "sau" } });
    expect(
      within(list)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Saúde3"]);
  });
});
