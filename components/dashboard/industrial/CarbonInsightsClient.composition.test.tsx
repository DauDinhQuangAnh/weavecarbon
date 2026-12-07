// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ inventories: vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "a", company_id: "company-a" } }) }));
vi.mock("@/contexts/DashboardContext", () => ({ useDashboardTitle: () => ({ setPageTitle: () => {} }) }));
vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ isRoot: true, canMutate: true }) }));
vi.mock("@/lib/demo/routes", () => ({ useAppRoutes: () => ({ toAppPath: (path: string) => path }) }));
vi.mock("@/lib/weave-v2/corporateGhgInventoryApi", () => ({ fetchCorporateGhgInventories: mocks.inventories }));
import CarbonInsightsClient from "./CarbonInsightsClient";
import { DEMO_INVENTORIES } from "@/lib/dashboard/industrialDemoData";

// Giống bản kiểm kê trên live (07/12): khai "Không gồm Scope 3" nhưng có dòng Scope 3 4,84 tCO₂e; Scope 1 + 2 = 42,77 tCO₂e.
function liveLikeInventory() {
  const base = DEMO_INVENTORIES[DEMO_INVENTORIES.length - 1];
  return {
    ...base,
    id: "inv-live",
    activitySnapshot: [
      { scope: "scope1", facilityReference: "NM-01", category: "stationary_combustion", accountingMethod: "direct", calculatedCo2eKg: 12_770 },
      { scope: "scope2", facilityReference: "NM-01", category: "purchased_electricity", accountingMethod: "location_based", calculatedCo2eKg: 30_000 },
      { scope: "scope3", facilityReference: "NM-01", category: "purchased_goods_and_services", accountingMethod: "spend_based", calculatedCo2eKg: 4_840 },
    ],
    result: { ...base.result, totals: { ...base.result.totals, scope1KgCo2e: 12_770, scope2LocationBasedKgCo2e: 30_000, scope2MarketBasedKgCo2e: null, scope3KgCo2e: null } },
  };
}

beforeEach(() => { vi.stubGlobal("React", React); vi.clearAllMocks(); mocks.inventories.mockResolvedValue([liveLikeInventory()]); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("/emissions — tỷ trọng và Scope 3 thống nhất", () => {
  it("tổng tỷ trọng bảng hoạt động là 100% (không còn 111,3%); thẻ Scope 3 có số, không cộng vào Scope 1 + 2", async () => {
    render(<CarbonInsightsClient mode="emissions" />);
    const table = await screen.findByRole("table");
    const foot = table.querySelector("tfoot") as HTMLElement;
    expect(within(foot).getByText(/100\.0\s*%/)).toBeInTheDocument();
    expect(screen.queryByText(/111[.,]3/)).not.toBeInTheDocument();
    expect(screen.getAllByText("4,84 tCO₂e").length).toBeGreaterThan(0);
    expect(screen.getByText(/bản kiểm kê khai “Không gồm Scope 3”/)).toBeInTheDocument();
  });
});
