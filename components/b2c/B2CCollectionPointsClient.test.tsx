// @vitest-environment jsdom

import React, { StrictMode } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  value: { user: null as null | { email: string; user_type: string }, loading: true, authStatus: "checking", signOut: vi.fn() },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next-intl", () => ({ useTranslations: () => Object.assign((key: string) => key, { has: () => false }) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), dismiss: vi.fn() }) }));
vi.mock("@/lib/demo/routes", () => ({ useAppRoutes: () => ({ toAppPath: (p: string) => p }) }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => auth.value }));
vi.mock("@/hooks/useUserProfile", () => ({ useUserProfile: () => ({ profile: null, isLoaded: true }) }));
vi.mock("@/components/b2c/B2CHeader", () => ({ default: () => <header /> }));
vi.mock("@/lib/b2cApi", () => ({
  fetchB2CCollectionPoints: vi.fn().mockResolvedValue({ items: [] }),
  fetchB2CNearbyCollectionPoints: vi.fn().mockResolvedValue({ items: [] }),
}));

import B2CCollectionPointsClient from "./B2CCollectionPointsClient";

const getCurrentPosition = vi.fn();

describe("B2CCollectionPointsClient auto-locate", () => {
  beforeEach(() => {
    getCurrentPosition.mockReset();
    Object.defineProperty(navigator, "geolocation", { value: { getCurrentPosition }, configurable: true });
    auth.value = { user: { email: "u@x.vn", user_type: "b2c" }, loading: false, authStatus: "authenticated", signOut: vi.fn() };
  });
  afterEach(() => cleanup());

  it("asks for the device location once after the user is loaded and shows locating", async () => {
    render(<B2CCollectionPointsClient />);
    await waitFor(() => expect(getCurrentPosition).toHaveBeenCalledTimes(1));
    expect(screen.getByText("Locating your device...")).toBeDefined();
  });

  it("asks only once under StrictMode double effects", async () => {
    render(
      <StrictMode>
        <B2CCollectionPointsClient />
      </StrictMode>
    );
    await waitFor(() => expect(getCurrentPosition).toHaveBeenCalled());
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it("waits while auth is still loading", async () => {
    auth.value = { user: null, loading: true, authStatus: "checking", signOut: vi.fn() };
    render(<B2CCollectionPointsClient />);
    await act(() => new Promise((r) => setTimeout(r, 20)));
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });
});
