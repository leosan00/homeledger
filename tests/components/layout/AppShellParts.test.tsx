/**
 * @jest-environment jsdom
 */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MobileTabBar, MoreSheet } from "@/components/layout/MobileNav";
import { PersonSwitcher } from "@/components/layout/PersonSwitcher";
import { BrandMark } from "@/components/layout/ShellControls";
import { Sidebar } from "@/components/layout/Sidebar";

describe("BrandMark", () => {
  it("draws the app icon from the shared svg source", () => {
    const { container } = render(<BrandMark />);
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("src", "/icons/icon.svg");
    expect(img).toHaveAttribute("alt", "");
  });
});

const people = [
  { id: "p1", name: "Felipe" },
  { id: "p2", name: "Ana" },
];

describe("PersonSwitcher", () => {
  it("offers the household plus each person and marks the current choice", async () => {
    const onChange = jest.fn();
    render(<PersonSwitcher people={people} value="p2" onChange={onChange} />);

    expect(screen.getByRole("button", { name: "Ana" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Casa" })).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(screen.getByRole("button", { name: "Casa" }));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("falls back to a select when there are too many people for segments", () => {
    const many = ["A", "B", "C", "D", "E"].map((n) => ({ id: n, name: n }));
    render(<PersonSwitcher people={many} value="" onChange={jest.fn()} />);
    expect(screen.getByRole("combobox", { name: "Visualizar como" })).toBeInTheDocument();
  });
});

describe("Sidebar", () => {
  function renderSidebar(
    pathname: string,
    pendingCount = 0,
    extra: { collapsed?: boolean; onToggleCollapsed?: () => void } = {},
  ) {
    return render(
      <Sidebar
        pathname={pathname}
        pendingCount={pendingCount}
        people={people}
        personId=""
        onPersonChange={jest.fn()}
        onOpenSearch={jest.fn()}
        collapsed={extra.collapsed ?? false}
        onToggleCollapsed={extra.onToggleCollapsed ?? jest.fn()}
      />,
    );
  }

  it("collapses from a button that says what it does", async () => {
    const onToggle = jest.fn();
    renderSidebar("/dashboard", 0, { onToggleCollapsed: onToggle });
    const button = screen.getByRole("button", { name: "Recolher menu" });
    expect(button).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalled();
  });

  it("keeps every section reachable by name when collapsed, with a hover label", () => {
    renderSidebar("/transactions", 3, { collapsed: true });
    const link = screen.getByRole("link", { name: "Transações" });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link).toHaveAttribute("title", "Transações");
    expect(
      screen.getByRole("status", { name: "3 compras na caixa de entrada" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Expandir menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("button", { name: "Buscar ou ir para…" })).toBeInTheDocument();
  });

  it("swaps the person segments for a compact menu when collapsed", () => {
    renderSidebar("/dashboard", 0, { collapsed: true });
    expect(screen.queryByRole("button", { name: "Felipe" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Visualizar como: Casa" })).toBeInTheDocument();
  });

  it("marks the section of the current route", () => {
    renderSidebar("/loyalty/abc");
    expect(screen.getByRole("link", { name: "Milhas" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Transações" })).not.toHaveAttribute("aria-current");
  });

  it("shows how many purchases wait for review", () => {
    renderSidebar("/dashboard", 7);
    expect(
      screen.getByRole("status", { name: "7 compras na caixa de entrada" }),
    ).toBeInTheDocument();
  });
});

describe("MobileTabBar and MoreSheet", () => {
  it("links the + tab to the new-transaction form", () => {
    render(
      <MobileTabBar
        pathname="/dashboard"
        pendingCount={0}
        moreOpen={false}
        onToggleMore={jest.fn()}
      />,
    );
    expect(screen.getByRole("link", { name: "Nova transação" })).toHaveAttribute(
      "href",
      "/transactions?new=1",
    );
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  });

  it("highlights Mais when the route has no tab of its own", () => {
    render(
      <MobileTabBar
        pathname="/categories"
        pendingCount={0}
        moreOpen={false}
        onToggleMore={jest.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Mais" })).toHaveClass("text-primary");
  });

  it("lists only the sections without a tab", () => {
    render(<MoreSheet open pathname="/dashboard" onClose={jest.fn()} />);
    const sheet = screen.getByRole("dialog", { name: "Mais seções" });
    expect(within(sheet).getByRole("link", { name: "Faturas" })).toBeInTheDocument();
    expect(within(sheet).queryByRole("link", { name: "Transações" })).not.toBeInTheDocument();
  });

  it("closes on Escape", async () => {
    const onClose = jest.fn();
    render(<MoreSheet open pathname="/dashboard" onClose={onClose} />);
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});
