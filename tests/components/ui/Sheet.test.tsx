/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Sheet } from "@/components/ui/sheet";

function Harness({ onClose = jest.fn() }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <Sheet
        open={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        title="Nova transação"
      >
        <input aria-label="Valor" />
      </Sheet>
    </>
  );
}

describe("Sheet", () => {
  it("renders nothing while closed", () => {
    render(<Harness />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is a labelled dialog that takes focus and gives it back on close", async () => {
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    opener.focus();
    fireEvent.click(opener);

    const dialog = await screen.findByRole("dialog", { name: "Nova transação" });
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it("closes on Escape", async () => {
    const onClose = jest.fn();
    render(<Harness onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });
});

describe("DropdownMenu", () => {
  function renderMenu() {
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    render(
      <DropdownMenu
        trigger={
          <button type="button" aria-label="Ações">
            ⋯
          </button>
        }
        items={[
          { label: "Editar", onClick: onEdit },
          { label: "Excluir", onClick: onDelete, variant: "destructive" },
        ]}
      />,
    );
    return { onEdit, onDelete, trigger: screen.getByRole("button", { name: "Ações" }) };
  }

  it("opens a menu of items from its trigger and runs the picked one", async () => {
    const { onDelete, trigger } = renderMenu();
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    fireEvent.click(trigger);
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Excluir" }));
    expect(onDelete).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const { trigger } = renderMenu();
    trigger.focus();
    fireEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    fireEvent.keyDown(menu, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });
});

describe("SegmentedControl", () => {
  it("marks the selected option and reports changes", () => {
    const onChange = jest.fn();
    render(
      <SegmentedControl
        label="Tipo"
        value="b"
        onChange={onChange}
        options={[
          { value: "a", label: "Despesa" },
          { value: "b", label: "Receita" },
        ]}
      />,
    );
    expect(screen.getByRole("group", { name: "Tipo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Receita" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Despesa" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    fireEvent.click(screen.getByRole("button", { name: "Despesa" }));
    expect(onChange).toHaveBeenCalledWith("a");
  });
});
