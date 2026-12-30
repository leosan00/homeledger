/**
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import { RowCategory } from "@/components/transactions/bulk-add/RowCategory";

const categories = [
  { id: "food", name: "Alimentação", parentId: null },
  { id: "market", name: "Supermercado", parentId: "food" },
];

describe("RowCategory", () => {
  it("shows the subcategory first, so a narrow field cuts the group and not it", () => {
    render(<RowCategory categories={categories} value="market" onChange={jest.fn()} />);

    const field = screen.getByRole("button");
    expect(field).toHaveTextContent("Supermercado · Alimentação");
    expect(screen.getByTitle("Alimentação/Supermercado")).toBeInTheDocument();
  });

  it("shows a group alone", () => {
    render(<RowCategory categories={categories} value="food" onChange={jest.fn()} />);

    expect(screen.getByRole("button")).toHaveTextContent(/^Alimentação$/);
  });

  it("asks for a category when there is none", () => {
    render(<RowCategory categories={categories} value="" onChange={jest.fn()} disabled />);

    expect(screen.getByRole("button", { name: "Selecione a categoria" })).toBeDisabled();
  });
});
