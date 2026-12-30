import "@testing-library/jest-dom";

// Recharts' ResponsiveContainer (shadcn charts) observes its parent; jsdom has no ResizeObserver.
const globalScope = globalThis as { window?: unknown; ResizeObserver?: unknown };
if (globalScope.window && !globalScope.ResizeObserver) {
  globalScope.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
