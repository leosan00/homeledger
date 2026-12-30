import { isActivePath, NAV_GROUPS } from "@/components/layout/navigation";

describe("isActivePath", () => {
  it("matches the exact route and its sub-routes", () => {
    expect(isActivePath("/loyalty", "/loyalty")).toBe(true);
    expect(isActivePath("/loyalty/abc", "/loyalty")).toBe(true);
  });

  it("does not match a route that only shares a prefix", () => {
    expect(isActivePath("/transactions-old", "/transactions")).toBe(false);
  });
});

describe("NAV_GROUPS", () => {
  it("lists every app section exactly once", () => {
    const hrefs = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toEqual(
      expect.arrayContaining([
        "/dashboard",
        "/chat",
        "/transactions",
        "/pending-transactions",
        "/billing-import",
        "/installments",
        "/credit-cards",
        "/loyalty",
        "/categories",
        "/people",
      ]),
    );
  });
});
