// @vitest-environment jsdom

import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DemoModeBanner from "@/components/demo/DemoModeBanner";
import { setAppLanguage } from "@/lib/i18n/appLanguage";

describe("DemoModeBanner", () => {
  beforeEach(() => {
    window.localStorage.clear();
    setAppLanguage("vi");
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the Auto-Play CTA button in B2B mode when onStartAutoPlay is provided", () => {
    const onStartAutoPlay = vi.fn();
    const onReset = vi.fn();

    render(
      <DemoModeBanner
        mode="b2b"
        variant="inline"
        onReset={onReset}
        onStartAutoPlay={onStartAutoPlay}
      />
    );

    const trigger = screen.getByTestId("demo-autoplay-trigger");
    expect(trigger.textContent).toContain("Xem trình diễn tự động");
    expect(trigger.getAttribute("data-demo-autoplay-control")).toBe("true");
    expect(trigger.hasAttribute("data-no-auto-i18n")).toBe(true);

    fireEvent.click(trigger);
    expect(onStartAutoPlay).toHaveBeenCalledTimes(1);
  });

  it("hides the Auto-Play CTA button in B2C mode", () => {
    const onStartAutoPlay = vi.fn();
    const onReset = vi.fn();

    render(
      <DemoModeBanner
        mode="b2c"
        onReset={onReset}
        onStartAutoPlay={onStartAutoPlay}
      />
    );

    expect(screen.queryByTestId("demo-autoplay-trigger")).toBeNull();
  });

  it("hides the Auto-Play CTA button when onStartAutoPlay is omitted", () => {
    render(<DemoModeBanner mode="b2b" onReset={vi.fn()} />);
    expect(screen.queryByTestId("demo-autoplay-trigger")).toBeNull();
  });

  it("switches Auto-Play CTA text cleanly between VI and EN and active state", () => {
    const onStartAutoPlay = vi.fn();
    const { rerender } = render(
      <DemoModeBanner
        mode="b2b"
        onReset={vi.fn()}
        onStartAutoPlay={onStartAutoPlay}
        autoPlayActive={false}
      />
    );

    expect(screen.getByTestId("demo-autoplay-trigger").textContent).toContain(
      "Xem trình diễn tự động"
    );

    act(() => {
      setAppLanguage("en");
    });
    expect(screen.getByTestId("demo-autoplay-trigger").textContent).toContain(
      "Auto-Play Demo"
    );

    rerender(
      <DemoModeBanner
        mode="b2b"
        onReset={vi.fn()}
        onStartAutoPlay={onStartAutoPlay}
        autoPlayActive={true}
      />
    );
    expect(screen.getByTestId("demo-autoplay-trigger").textContent).toContain(
      "Playing Demo..."
    );

    act(() => {
      setAppLanguage("vi");
    });
    expect(screen.getByTestId("demo-autoplay-trigger").textContent).toContain(
      "Đang trình diễn..."
    );
  });

  it("keeps the Reset button working as before", () => {
    const onReset = vi.fn();
    render(
      <DemoModeBanner
        mode="b2b"
        onReset={onReset}
        onStartAutoPlay={vi.fn()}
      />
    );

    const resetBtn = screen.getByRole("button", { name: /Khôi phục dữ liệu mẫu/i });
    fireEvent.click(resetBtn);
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
