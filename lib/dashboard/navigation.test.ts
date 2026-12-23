import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  ALL_MENU_PATHS,
  ROOT_MENU_ITEMS,
  SIDEBAR_GROUPS,
  TAIL_MENU_ITEMS,
  canShowNavigation,
  isNavigationActive,
  isNavigationEntryActive,
} from "./navigation";
import { DEFAULT_PILOT_FLAGS, type WorkspaceProfile } from "@/lib/workspace/workspaceProfile";

const profileFor = (mode: WorkspaceProfile["mode"], pilots = DEFAULT_PILOT_FLAGS): WorkspaceProfile => ({
  mode,
  industry: "general",
  pilots: { ...pilots },
  configured: true,
});

describe("navigation (Dual-Mode consolidated sidebar)", () => {
  it("keeps Overview at root, 4 consolidated groups, and Inbox / Report Builder / Billing at tail", () => {
    expect(ROOT_MENU_ITEMS.map((row) => row.path)).toEqual(["/overview"]);
    expect(SIDEBAR_GROUPS.map((group) => group.id)).toEqual([
      "catalog",
      "supply-chain",
      "analytics-compliance",
      "pilot",
    ]);
    expect(TAIL_MENU_ITEMS.map((row) => row.path)).toEqual(["/inbox", "/report-builder", "/billing"]);
  });

  it("has no duplicate primary paths and every primary route has both dashboard and demo pages", () => {
    expect(new Set(ALL_MENU_PATHS).size).toBe(ALL_MENU_PATHS.length);
    ALL_MENU_PATHS.forEach((route) =>
      ["(dashboard)", "demo"].forEach((segment) => {
        expect(
          fs.existsSync(path.join(process.cwd(), "app", segment, route, "page.tsx")),
          `${segment}${route}`
        ).toBe(true);
      })
    );
  });

  it("enforces trial, demo, settings, workspace mode, and pilot visibility rules", () => {
    const access = { isDemo: false, isTrial: true, canAccessSettings: false };
    expect(canShowNavigation("/export", access)).toBe(false);
    expect(canShowNavigation("/reports", access)).toBe(false);
    expect(canShowNavigation("/report-builder", access)).toBe(false);
    expect(canShowNavigation("/settings", access)).toBe(false);
    expect(canShowNavigation("/settings", { ...access, isTrial: false, canAccessSettings: true })).toBe(true);

    // Demo bypasses trial & settings lock
    expect(canShowNavigation("/settings", { ...access, isDemo: true, canAccessSettings: false })).toBe(true);
    expect(canShowNavigation("/export", { ...access, isDemo: true })).toBe(true);
    expect(canShowNavigation("/report-builder", { ...access, isDemo: true })).toBe(true);

    // Workspace mode & pilot flags gate sidebar visibility
    const fullAccess = { isDemo: false, isTrial: false, canAccessSettings: true };
    const modeA = profileFor("product_export");
    expect(canShowNavigation("/products", fullAccess, modeA)).toBe(true);
    expect(canShowNavigation("/facilities", fullAccess, modeA)).toBe(false);
    expect(canShowNavigation("/connected-data", fullAccess, modeA)).toBe(false);

    const modeB = profileFor("industrial_mrv");
    expect(canShowNavigation("/facilities", fullAccess, modeB)).toBe(true);
    expect(canShowNavigation("/products", fullAccess, modeB)).toBe(false);

    const hybridWithWeaveNode = profileFor("hybrid", { ...DEFAULT_PILOT_FLAGS, weavenode: true });
    expect(canShowNavigation("/connected-data", fullAccess, hybridWithWeaveNode)).toBe(true);
    expect(canShowNavigation("/climate-risk", fullAccess, hybridWithWeaveNode)).toBe(false);
  });

  it("matches subpaths and consolidated child route aliases without prefix collisions", () => {
    expect(isNavigationActive("/export/abc", "/export")).toBe(true);
    expect(isNavigationActive("/exporter", "/export")).toBe(false);
    expect(isNavigationActive("/demo/evidence-graph", "/demo/evidence")).toBe(false);

    const verificationEntry = SIDEBAR_GROUPS.find((g) => g.id === "analytics-compliance")!.items.find(
      (i) => i.path === "/verification"
    )!;
    expect(isNavigationEntryActive("/evidence-graph", verificationEntry)).toBe(true);
    expect(isNavigationEntryActive("/audit-trail", verificationEntry)).toBe(true);
    expect(isNavigationEntryActive("/demo/evidence-graph", verificationEntry, (p) => `/demo${p}`)).toBe(true);
    expect(isNavigationEntryActive("/evidence", verificationEntry)).toBe(false);
  });
});
