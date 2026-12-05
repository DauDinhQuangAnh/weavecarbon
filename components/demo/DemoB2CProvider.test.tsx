// @vitest-environment jsdom

import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  setApiRequestAdapter: vi.fn(),
  adapter: vi.fn(),
}));

vi.mock("@/lib/apiClient", () => ({
  setApiRequestAdapter: mocks.setApiRequestAdapter,
  invalidateApiResponseCache: vi.fn(),
}));
vi.mock("@/lib/demo/apiAdapter", () => ({ createDemoB2CApiRequestAdapter: () => mocks.adapter }));
vi.mock("@/lib/demo/domain/b2c", () => ({ resetDemoB2CState: vi.fn() }));
vi.mock("@/components/demo/DemoModeBanner", () => ({ default: () => <div data-testid="banner" /> }));

import DemoB2CProvider, { useDemoB2C } from "./DemoB2CProvider";

function Child() {
  const { ready } = useDemoB2C();
  return <p>{ready ? "child ready" : "child waiting"}</p>;
}

describe("DemoB2CProvider", () => {
  beforeEach(() => mocks.setApiRequestAdapter.mockReset());
  afterEach(() => cleanup());

  it("installs the demo adapter before showing the app", async () => {
    render(
      <DemoB2CProvider>
        <Child />
      </DemoB2CProvider>
    );
    expect(await screen.findByText("child ready")).toBeDefined();
    expect(mocks.setApiRequestAdapter).toHaveBeenCalledWith(mocks.adapter);
  });

  it("removes the adapter when leaving demo mode", async () => {
    const view = render(
      <DemoB2CProvider>
        <Child />
      </DemoB2CProvider>
    );
    await screen.findByText("child ready");
    view.unmount();
    expect(mocks.setApiRequestAdapter).toHaveBeenLastCalledWith(null);
  });

  it("shows an error when the adapter cannot be installed", async () => {
    mocks.setApiRequestAdapter.mockImplementationOnce(() => {
      throw new Error("adapter boom");
    });
    render(
      <DemoB2CProvider>
        <Child />
      </DemoB2CProvider>
    );
    expect(await screen.findByText(/adapter boom/)).toBeDefined();
    expect(screen.queryByText("child ready")).toBeNull();
  });
});
