// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ path: "/overview", demo: false, trial: false, settings: true }));
vi.mock("next/navigation", () => ({ usePathname: () => state.path, useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "a" }, isDemoSession: state.demo, signOut: vi.fn(), exitDemoSession: vi.fn() }),
}));
vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ canAccessSettings: state.settings, isTrialPlan: state.trial }),
}));
vi.mock("@/lib/apiClient", () => ({ authTokenStore: { getAccessToken: () => null } }));
vi.mock("@/lib/demo/routes", async () => {
  const { useMemo } = await import("react");
  return {
    useAppRoutes: () => {
      const demo = state.demo;
      return useMemo(
        () => ({
          toAppPath: (path: string) => (demo ? `/demo${path}` : path),
          homePath: demo ? "/demo/overview" : "/overview",
        }),
        [demo]
      );
    },
  };
});
import DashboardSidebar from "./DashboardSidebar";
const props = {
  company: null,
  profile: null,
  currentPlan: "standard",
  sidebarOpen: true,
  onToggleSidebar: vi.fn(),
};
beforeEach(() => {
  window.localStorage.clear();
  state.path = "/overview";
  state.demo = false;
  state.trial = false;
  state.settings = true;
});
afterEach(cleanup);

describe("sidebar rendering (Dual-Mode consolidated navigation)", () => {
  it("renders overview first, hides pilot group by default, and puts inbox / reports / billing / settings at the tail", () => {
    state.path = "/overview";
    render(<DashboardSidebar {...props} />);
    const hrefs = [...screen.getByRole("navigation").querySelectorAll("a")].map((link) =>
      link.getAttribute("href")
    );
    expect(hrefs[0]).toBe("/overview");
    expect(hrefs.slice(-4)).toEqual(["/inbox", "/report-builder", "/billing", "/settings"]);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(screen.queryByRole("button", { name: "Thí điểm (Pilot)" })).toBeNull();
    expect(screen.getByRole("link", { name: "overview" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "overview" })).not.toHaveAttribute("title");
  });

  it("applies demo prefixes, shows every active mode feature, and lets demo switch workspace modes", () => {
    state.demo = true;
    state.trial = true;
    state.settings = false;
    state.path = "/demo/products";
    render(<DashboardSidebar {...props} />);
    expect(screen.getByRole("link", { name: "product" })).toHaveAttribute("href", "/demo/products");
    expect(screen.getByRole("link", { name: "reports" })).toHaveAttribute("href", "/demo/report-builder");
    expect(screen.getByRole("link", { name: "settings" })).toHaveAttribute("href", "/demo/settings");

    const modeSelect = screen.getByLabelText("Chế độ không gian làm việc");
    fireEvent.change(modeSelect, { target: { value: "product_export" } });
    expect(screen.queryByRole("link", { name: "Cơ sở & Quy trình" })).toBeNull();
    expect(screen.getByRole("link", { name: "product" })).toBeInTheDocument();

    fireEvent.change(modeSelect, { target: { value: "industrial_mrv" } });
    expect(screen.queryByRole("link", { name: "product" })).toBeNull();
    expect(screen.getByRole("link", { name: "Cơ sở & Quy trình" })).toBeInTheDocument();
  });

  it("keeps trial restrictions for signed-in accounts", () => {
    state.trial = true;
    state.path = "/products";
    render(<DashboardSidebar {...props} />);
    expect(screen.queryByRole("link", { name: "export" })).toBeNull();
    expect(screen.queryByRole("link", { name: "reports" })).toBeNull();
  });

  it("highlights the merged parent route for consolidated child pages and permits group toggles", () => {
    state.path = "/evidence-graph";
    render(<DashboardSidebar {...props} />);
    const toggle = screen.getByRole("button", { name: "Phát thải & Tuân thủ" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Kiểm toán & Xác minh" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "evidence" })).not.toHaveAttribute("aria-current");
    fireEvent.click(toggle);
    expect(screen.queryByRole("link", { name: "Kiểm toán & Xác minh" })).toBeNull();
  });
});
