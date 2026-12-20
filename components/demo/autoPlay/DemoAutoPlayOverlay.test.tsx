// @vitest-environment jsdom

import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setAppLanguage } from "@/lib/i18n/appLanguage";

const navMocks = vi.hoisted(() => {
  const push = vi.fn();
  return {
    push,
    router: { push },
    pathname: "/demo/overview",
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => navMocks.router,
  usePathname: () => navMocks.pathname,
}));

import DemoAutoPlayOverlay, {
  CONTROL_BAR_AUTO_HIDE_MS,
} from "@/components/demo/autoPlay/DemoAutoPlayOverlay";
import VirtualCursor from "@/components/demo/autoPlay/VirtualCursor";
import SpotlightCaption, {
  computeCalloutPosition,
} from "@/components/demo/autoPlay/SpotlightCaption";

function mockMatchMedia(reducedMotion: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? reducedMotion : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("DemoAutoPlayOverlay", () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    navMocks.push.mockReset();
    navMocks.pathname = "/demo/overview";
    window.localStorage.clear();
    setAppLanguage("vi");
    mockMatchMedia(false);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders floating control bar controls and toggles speed 1x -> 1.5x -> 1x", async () => {
    const onClose = vi.fn();
    render(<DemoAutoPlayOverlay onClose={onClose} />);
    await act(async () => {
      await Promise.resolve();
    });

    const bar = screen.getByTestId("demo-autoplay-control-bar");
    expect(bar.getAttribute("data-demo-autoplay-control")).toBe("true");
    expect(bar.hasAttribute("data-no-auto-i18n")).toBe(true);
    expect(screen.getByTestId("demo-autoplay-overlay").hasAttribute("data-no-auto-i18n")).toBe(true);
    expect(screen.getByTestId("demo-virtual-cursor").hasAttribute("data-no-auto-i18n")).toBe(true);

    expect(screen.getByTestId("demo-autoplay-prev")).toBeDefined();
    expect(screen.getByTestId("demo-autoplay-play-pause")).toBeDefined();
    expect(screen.getByTestId("demo-autoplay-next")).toBeDefined();
    expect(screen.getByTestId("demo-autoplay-stop")).toBeDefined();

    // Full 28-page progress bar + quick-jump stage selector
    expect(screen.getByTestId("demo-autoplay-progress-bar")).toBeDefined();
    const stageSelect = screen.getByTestId("demo-autoplay-stage-select") as HTMLSelectElement;
    expect(stageSelect.options).toHaveLength(28);

    const speedBtn = screen.getByTestId("demo-autoplay-speed");
    expect(speedBtn.textContent).toContain("1x");

    fireEvent.click(speedBtn);
    expect(speedBtn.textContent).toContain("1.5x");

    fireEvent.click(speedBtn);
    expect(speedBtn.textContent).toContain("1x");

    // Manual pause & resume
    const playPauseBtn = screen.getByTestId("demo-autoplay-play-pause");
    expect(playPauseBtn.textContent).toContain("Tạm dừng");
    fireEvent.click(playPauseBtn);
    expect(bar.getAttribute("data-status")).toBe("paused");
    expect(playPauseBtn.textContent).toContain("Tiếp tục");

    fireEvent.click(playPauseBtn);
    expect(bar.getAttribute("data-status")).toBe("playing");

    // Stop closes overlay
    fireEvent.click(screen.getByTestId("demo-autoplay-stop"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders bilingual VI and EN labels dynamically via setAppLanguage", async () => {
    render(<DemoAutoPlayOverlay />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId("demo-autoplay-stage-counter").textContent).toBe("Chặng 1/28");
    expect(screen.getByTestId("demo-autoplay-play-pause").textContent).toContain("Tạm dừng");
    expect(screen.getByTestId("demo-autoplay-stop").textContent).toContain("Dừng");

    act(() => {
      setAppLanguage("en");
    });

    expect(screen.getByTestId("demo-autoplay-stage-counter").textContent).toBe("Stage 1/28");
    expect(screen.getByTestId("demo-autoplay-play-pause").textContent).toContain("Pause");
    expect(screen.getByTestId("demo-autoplay-stop").textContent).toContain("Stop");
  });

  it("auto-pauses on trusted pointerdown outside control bar, ignores control bar clicks and untrusted synthetic events", () => {
    const pointerListeners: Array<(e: PointerEvent) => void> = [];
    const originalAdd = window.addEventListener.bind(window);
    vi.spyOn(window, "addEventListener").mockImplementation(
      (
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | AddEventListenerOptions
      ) => {
        if (type === "pointerdown" && typeof listener === "function") {
          pointerListeners.push(listener as (e: PointerEvent) => void);
        }
        return originalAdd(type, listener, options);
      }
    );

    render(
      <div>
        <button type="button" data-testid="outside-workspace-btn">
          Outside Button
        </button>
        <DemoAutoPlayOverlay />
      </div>
    );

    const bar = screen.getByTestId("demo-autoplay-control-bar");
    const outsideBtn = screen.getByTestId("outside-workspace-btn");
    const speedBtn = screen.getByTestId("demo-autoplay-speed");

    expect(bar.getAttribute("data-status")).toBe("playing");
    expect(pointerListeners.length).toBeGreaterThan(0);

    // 1. Untrusted synthetic pointerdown outside (like virtual cursor clicks) must NOT pause
    act(() => {
      outsideBtn.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true }));
    });
    expect(bar.getAttribute("data-status")).toBe("playing");

    // 2. Trusted pointerdown INSIDE control bar must NOT pause
    act(() => {
      const trustedInside = {
        isTrusted: true,
        target: speedBtn,
      } as unknown as PointerEvent;
      pointerListeners.forEach((fn) => fn(trustedInside));
    });
    expect(bar.getAttribute("data-status")).toBe("playing");

    // 3. Trusted pointerdown OUTSIDE control bar MUST pause immediately
    act(() => {
      const trustedOutside = {
        isTrusted: true,
        target: outsideBtn,
      } as unknown as PointerEvent;
      pointerListeners.forEach((fn) => fn(trustedOutside));
    });
    expect(bar.getAttribute("data-status")).toBe("paused");
    expect(screen.getByTestId("demo-autoplay-pause-notice")).toBeDefined();
  });

  it("auto-pauses on trusted Escape while playing and closes on second trusted Escape while paused", () => {
    const keydownListeners: Array<(e: KeyboardEvent) => void> = [];
    const originalAdd = window.addEventListener.bind(window);
    vi.spyOn(window, "addEventListener").mockImplementation(
      (
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | AddEventListenerOptions
      ) => {
        if (type === "keydown" && typeof listener === "function") {
          keydownListeners.push(listener as (e: KeyboardEvent) => void);
        }
        return originalAdd(type, listener, options);
      }
    );

    const onClose = vi.fn();
    render(<DemoAutoPlayOverlay onClose={onClose} />);

    const bar = screen.getByTestId("demo-autoplay-control-bar");
    expect(bar.getAttribute("data-status")).toBe("playing");
    expect(keydownListeners.length).toBeGreaterThan(0);

    const preventDefault1 = vi.fn();
    const stopPropagation1 = vi.fn();

    // First trusted Escape pauses playback
    act(() => {
      const escEvent = {
        key: "Escape",
        isTrusted: true,
        preventDefault: preventDefault1,
        stopPropagation: stopPropagation1,
      } as unknown as KeyboardEvent;
      keydownListeners.forEach((fn) => fn(escEvent));
    });
    expect(preventDefault1).toHaveBeenCalledTimes(1);
    expect(stopPropagation1).toHaveBeenCalledTimes(1);
    expect(bar.getAttribute("data-status")).toBe("paused");
    expect(screen.getByTestId("demo-autoplay-pause-notice")).toBeDefined();
    expect(onClose).not.toHaveBeenCalled();

    // Second trusted Escape closes overlay cleanly
    act(() => {
      const escEvent2 = {
        key: "Escape",
        isTrusted: true,
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
      } as unknown as KeyboardEvent;
      keydownListeners.forEach((fn) => fn(escEvent2));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("respects prefers-reduced-motion: reduce on overlay, cursor, and control bar", async () => {
    mockMatchMedia(true);
    render(<DemoAutoPlayOverlay />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId("demo-autoplay-overlay").getAttribute("data-reduced-motion")).toBe("true");
    expect(screen.getByTestId("demo-virtual-cursor").getAttribute("data-reduced-motion")).toBe("true");
    expect(screen.getByTestId("demo-autoplay-control-bar").getAttribute("data-reduced-motion")).toBe("true");
  });

  it("navigates across all 28 stages using Next, Prev, and quick-jump stage selector", async () => {
    render(<DemoAutoPlayOverlay />);
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByTestId("demo-autoplay-next"));
    expect(screen.getByTestId("demo-autoplay-stage-counter").textContent).toBe("Chặng 2/28");

    await act(async () => {
      await Promise.resolve();
    });
    expect(navMocks.push).toHaveBeenCalledWith("/demo/emissions");

    fireEvent.change(screen.getByTestId("demo-autoplay-stage-select"), {
      target: { value: "22" },
    });
    expect(screen.getByTestId("demo-autoplay-stage-counter").textContent).toBe("Chặng 23/28");

    await act(async () => {
      await Promise.resolve();
    });
    expect(navMocks.push).toHaveBeenCalledWith("/demo/mitigation-operations");

    fireEvent.click(screen.getByTestId("demo-autoplay-prev"));
    expect(screen.getByTestId("demo-autoplay-stage-counter").textContent).toBe("Chặng 22/28");
    await act(async () => {
      await Promise.resolve();
    });
  });

  it("flips the VirtualCursor floating badge to the left near the right viewport edge", () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1440,
    });

    const { rerender } = render(
      <VirtualCursor
        x={400}
        y={240}
        visible={true}
        clickNonce={0}
        reducedMotion={false}
        label="WeaveCarbon Demo"
      />
    );
    expect(
      screen.getByTestId("demo-virtual-cursor-badge").getAttribute("data-badge-side")
    ).toBe("right");

    rerender(
      <VirtualCursor
        x={1350}
        y={240}
        visible={true}
        clickNonce={0}
        reducedMotion={false}
        label="WeaveCarbon Demo"
      />
    );
    expect(
      screen.getByTestId("demo-virtual-cursor-badge").getAttribute("data-badge-side")
    ).toBe("left");
  });

  it("auto-hides the floating control bar after 7s of inactivity while playing and restores it on screen click", async () => {
    vi.useFakeTimers();
    const pointerListeners: Array<(e: PointerEvent) => void> = [];
    const originalAdd = window.addEventListener.bind(window);
    vi.spyOn(window, "addEventListener").mockImplementation(
      (
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | AddEventListenerOptions
      ) => {
        if (type === "pointerdown" && typeof listener === "function") {
          pointerListeners.push(listener as (e: PointerEvent) => void);
        }
        return originalAdd(type, listener, options);
      }
    );

    try {
      render(
        <div>
          <button type="button" data-testid="outside-hide-btn">
            Outside
          </button>
          <DemoAutoPlayOverlay />
        </div>
      );
      await act(async () => {
        await Promise.resolve();
      });

      const bar = screen.getByTestId("demo-autoplay-control-bar");
      const outsideBtn = screen.getByTestId("outside-hide-btn");
      expect(bar.getAttribute("data-auto-hidden")).toBe("false");

      // Still visible just before 7s
      await act(async () => {
        vi.advanceTimersByTime(CONTROL_BAR_AUTO_HIDE_MS - 100);
        await Promise.resolve();
      });
      expect(bar.getAttribute("data-auto-hidden")).toBe("false");

      // Hidden at 7s with no screen interaction
      await act(async () => {
        vi.advanceTimersByTime(100);
        await Promise.resolve();
      });
      expect(bar.getAttribute("data-auto-hidden")).toBe("true");
      expect(bar.getAttribute("aria-hidden")).toBe("true");

      // Clicking the screen brings the bar back and pauses playback
      await act(async () => {
        const trustedOutside = {
          isTrusted: true,
          target: outsideBtn,
        } as unknown as PointerEvent;
        pointerListeners.forEach((fn) => fn(trustedOutside));
        await Promise.resolve();
      });
      expect(bar.getAttribute("data-status")).toBe("paused");
      expect(bar.getAttribute("data-auto-hidden")).toBe("false");

      // Remains visible indefinitely while paused
      await act(async () => {
        vi.advanceTimersByTime(CONTROL_BAR_AUTO_HIDE_MS * 2);
        await Promise.resolve();
      });
      expect(bar.getAttribute("data-auto-hidden")).toBe("false");

      // Resuming starts a fresh 7s auto-hide timer
      await act(async () => {
        fireEvent.click(screen.getByTestId("demo-autoplay-play-pause"));
        await Promise.resolve();
      });
      expect(bar.getAttribute("data-status")).toBe("playing");
      expect(bar.getAttribute("data-auto-hidden")).toBe("false");

      await act(async () => {
        vi.advanceTimersByTime(CONTROL_BAR_AUTO_HIDE_MS);
        await Promise.resolve();
      });
      expect(bar.getAttribute("data-auto-hidden")).toBe("true");
    } finally {
      vi.useRealTimers();
    }
  });

  it("renders SpotlightCaption with concise narration and smart placement without covering the target", () => {
    // 1. Target near top -> places callout cleanly below
    const belowPos = computeCalloutPosition(
      { top: 120, left: 320, width: 600, height: 220, borderRadius: 12 },
      1440,
      900,
      true
    );
    expect(belowPos.placement).toBe("below");
    expect(belowPos.top).toBeGreaterThan(340);

    // 2. Target near bottom -> places callout cleanly above
    const abovePos = computeCalloutPosition(
      { top: 560, left: 320, width: 600, height: 240, borderRadius: 12 },
      1440,
      900,
      true
    );
    expect(abovePos.placement).toBe("above");
    expect(abovePos.top).toBeLessThan(560);

    // 3. Full-viewport modal -> docks safely in top-right corner
    const cornerPos = computeCalloutPosition(
      { top: 40, left: 120, width: 1200, height: 820, borderRadius: 12 },
      1440,
      900,
      false
    );
    expect(cornerPos.placement).toBe("corner");
    expect(cornerPos.top).toBe(18);

    // 4. Component renders non-interactive bilingual callout with data-no-auto-i18n
    render(
      <SpotlightCaption
        rect={{ top: 140, left: 320, width: 520, height: 260, borderRadius: 12 }}
        stageCounter="Chặng 1/6"
        label="Biểu đồ phát thải CO₂e theo sản phẩm"
        caption="So sánh lượng khí thải của từng dòng sản phẩm để nhận diện nhanh mặt hàng phát thải cao nhất."
        visible={true}
        controlBarVisible={false}
        reducedMotion={false}
      />
    );
    const callout = screen.getByTestId("demo-spotlight-caption");
    expect(callout.hasAttribute("data-no-auto-i18n")).toBe(true);
    expect(callout.className).toContain("pointer-events-none");
    expect(screen.getByTestId("demo-spotlight-caption-title").textContent).toBe(
      "Biểu đồ phát thải CO₂e theo sản phẩm"
    );
    expect(screen.getByTestId("demo-spotlight-caption-body").textContent).toContain(
      "So sánh lượng khí thải"
    );
  });

  it("loops continuously back to Stage 1 (/demo/overview) after completing Stage 28 (/demo/settings)", async () => {
    vi.useFakeTimers();
    navMocks.pathname = "/demo/settings";
    try {
      render(<DemoAutoPlayOverlay initialStageIndex={27} />);
      await act(async () => {
        await Promise.resolve();
      });

      const bar = screen.getByTestId("demo-autoplay-control-bar");
      expect(screen.getByTestId("demo-autoplay-stage-counter").textContent).toBe("Chặng 28/28");
      expect(bar.getAttribute("data-status")).toBe("playing");

      // Advance past Stage 28's wait timeouts (no targets in bare jsdom -> skips through all actions)
      for (let tick = 0; tick < 6; tick += 1) {
        await act(async () => {
          vi.advanceTimersByTime(5000);
          await Promise.resolve();
        });
      }

      // Should have looped back to Stage 1 while remaining in playing state
      expect(bar.getAttribute("data-status")).toBe("playing");
      expect(screen.getByTestId("demo-autoplay-stage-counter").textContent).toBe("Chặng 1/28");
      expect(navMocks.push).toHaveBeenCalledWith("/demo/overview");
    } finally {
      vi.useRealTimers();
    }
  });
});
