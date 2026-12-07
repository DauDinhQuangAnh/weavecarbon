// @vitest-environment jsdom
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ path: "/overview", demo: false, trial: false, settings: true }));
vi.mock("next/navigation", () => ({ usePathname: () => state.path, useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "a" }, isDemoSession: state.demo, signOut: vi.fn(), exitDemoSession: vi.fn() }) }));
vi.mock("@/hooks/usePermissions", () => ({ usePermissions: () => ({ canAccessSettings: state.settings, isTrialPlan: state.trial }) }));
vi.mock("@/lib/apiClient", () => ({ authTokenStore: { getAccessToken: () => null } }));
vi.mock("@/lib/demo/routes", async () => {
  const { useMemo } = await import("react");
  return { useAppRoutes: () => {
    const demo = state.demo;
    return useMemo(() => ({ toAppPath: (path: string) => demo ? `/demo${path}` : path, homePath: demo ? "/demo/overview" : "/overview" }), [demo]);
  } };
});
import DashboardSidebar from "./DashboardSidebar";
const props = { company: null, profile: null, currentPlan: "standard", sidebarOpen: true, onToggleSidebar: vi.fn() };
beforeEach(() => { state.path = "/overview"; state.demo = false; state.trial = false; state.settings = true; });
afterEach(cleanup);
describe("mobile drawer speed", () => {
  it("slides in at most 200ms (no 300ms transition)", () => {
    const { container } = render(<DashboardSidebar {...props} />);
    const drawer = container.querySelector("aside") as HTMLElement;
    const durations = [...drawer.className.matchAll(/(?:^|\s)duration-(\d+)/g)].map((m) => Number(m[1]));
    expect(durations.length).toBeGreaterThan(0);
    expect(Math.max(...durations)).toBeLessThanOrEqual(200);
    expect(drawer.className).toMatch(/ease-out/);
    expect(drawer.className).toMatch(/motion-reduce:transition-none/);
  });
});
