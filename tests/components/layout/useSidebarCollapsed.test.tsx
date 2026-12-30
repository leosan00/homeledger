/**
 * @jest-environment jsdom
 */

import { act, renderHook } from "@testing-library/react";
import {
  resolveCollapsed,
  SIDEBAR_STORAGE_KEY,
  useSidebarCollapsed,
} from "@/components/layout/useSidebarCollapsed";

function mockNarrow(narrow: boolean) {
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({
    matches: narrow,
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  }));
}

describe("resolveCollapsed", () => {
  it("follows the saved choice, else collapses on narrow desktops", () => {
    expect(resolveCollapsed(true, false)).toBe(true);
    expect(resolveCollapsed(false, true)).toBe(false);
    expect(resolveCollapsed(null, true)).toBe(true);
    expect(resolveCollapsed(null, false)).toBe(false);
  });
});

describe("useSidebarCollapsed", () => {
  beforeEach(() => localStorage.clear());

  it("starts collapsed on a narrow desktop with no saved choice", () => {
    mockNarrow(true);
    const { result } = renderHook(() => useSidebarCollapsed());
    expect(result.current.collapsed).toBe(true);
  });

  it("restores and saves the user's choice", () => {
    mockNarrow(false);
    localStorage.setItem(SIDEBAR_STORAGE_KEY, "1");
    const { result } = renderHook(() => useSidebarCollapsed());
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.collapsed).toBe(false);
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("0");
  });

  it("toggles with Ctrl+B or ⌘B", () => {
    mockNarrow(false);
    const { result } = renderHook(() => useSidebarCollapsed());
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "b", ctrlKey: true }));
    });
    expect(result.current.collapsed).toBe(true);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "b", metaKey: true }));
    });
    expect(result.current.collapsed).toBe(false);
  });
});
