/**
 * @jest-environment jsdom
 */

import { act, renderHook } from "@testing-library/react";
import { useBulkRows } from "@/components/transactions/bulk-add/useBulkRows";

const DEFAULTS = { personId: "person-1", date: "2026-08-17", payment: "PIX" };

function setup() {
  return renderHook(() => useBulkRows(DEFAULTS));
}

describe("useBulkRows", () => {
  it("starts with one row built from the defaults", () => {
    const { result } = setup();
    expect(result.current.rows).toHaveLength(1);
    expect(result.current.rows[0]).toMatchObject(DEFAULTS);
  });

  it("adds rows from the current defaults and returns the new id", () => {
    const { result } = setup();
    act(() => result.current.setDefaults({ payment: "card:c1" }));
    let id = "";
    act(() => {
      id = result.current.addRow();
    });

    expect(result.current.rows).toHaveLength(2);
    expect(result.current.rows[1]).toMatchObject({ clientId: id, payment: "card:c1" });
  });

  it("applies changed defaults to blank rows only", () => {
    const { result } = setup();
    act(() => {
      result.current.addRow();
    });
    act(() => result.current.editRow(result.current.rows[0].clientId, { amount: "10,00" }));
    act(() => result.current.setDefaults({ personId: "person-2" }));

    expect(result.current.rows.map((r) => r.personId)).toEqual(["person-1", "person-2"]);
    expect(result.current.defaults.personId).toBe("person-2");
  });

  it("clears a row's error when it is edited", () => {
    const { result } = setup();
    const id = result.current.rows[0].clientId;
    act(() => result.current.updateRow(id, { status: "error", error: "x" }));
    act(() => result.current.editRow(id, { description: "Mercado" }));

    expect(result.current.rows[0]).toMatchObject({ status: "pending", description: "Mercado" });
    expect(result.current.rows[0].error).toBeUndefined();
  });

  it("duplicates a row right below it and removes rows", () => {
    const { result } = setup();
    act(() => {
      result.current.addRow();
    });
    const [first, second] = result.current.rows;
    act(() => result.current.editRow(first.clientId, { description: "Uber", amount: "9,00" }));
    act(() => {
      result.current.duplicateRow(first.clientId);
    });

    expect(result.current.rows.map((r) => r.description)).toEqual(["Uber", "Uber", ""]);
    expect(result.current.rows[1].amount).toBe("");

    act(() => result.current.removeRow(second.clientId));
    expect(result.current.rows).toHaveLength(2);
  });
});
