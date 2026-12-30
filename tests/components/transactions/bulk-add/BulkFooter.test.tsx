/**
 * @jest-environment jsdom
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { BulkFooter } from "@/components/transactions/bulk-add/BulkFooter";

describe("BulkFooter", () => {
  const base = {
    totals: { count: 0, expenseCents: 0, incomeCents: 0 },
    progress: null,
    submitting: false,
    onSubmit: jest.fn(),
  };

  it("says nothing is waiting yet and disables saving", () => {
    render(<BulkFooter {...base} />);

    expect(screen.getByText("Nada para salvar ainda.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar 0 lançamentos" })).toBeDisabled();
  });

  it("names the count with signed expense and income totals", () => {
    render(
      <BulkFooter {...base} totals={{ count: 3, expenseCents: 123456, incomeCents: 50000 }} />,
    );

    expect(screen.getByText("3 lançamentos")).toBeInTheDocument();
    expect(screen.getByText(/−R\$\s1\.234,56/)).toBeInTheDocument();
    expect(screen.getByText(/\+R\$\s500,00/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar 3 lançamentos" })).toBeEnabled();
  });

  it("uses the singular for one entry", () => {
    render(<BulkFooter {...base} totals={{ count: 1, expenseCents: 100, incomeCents: 0 }} />);

    expect(screen.getByRole("button", { name: "Salvar 1 lançamento" })).toBeInTheDocument();
  });

  it("shows progress while saving", () => {
    render(
      <BulkFooter
        {...base}
        totals={{ count: 5, expenseCents: 0, incomeCents: 0 }}
        submitting
        progress={{ current: 2, total: 5 }}
      />,
    );

    expect(screen.getByText("Salvando 2 de 5…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvando…" })).toBeDisabled();
  });

  it("saves on click and links back to Transações", () => {
    const onSubmit = jest.fn();
    render(
      <BulkFooter
        {...base}
        totals={{ count: 1, expenseCents: 100, incomeCents: 0 }}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Salvar 1 lançamento" }));
    expect(onSubmit).toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Cancelar" })).toHaveAttribute("href", "/transactions");
  });
});
