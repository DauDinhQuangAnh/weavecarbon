// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  animateRangeSliderLive,
  AUTO_PLAY_CONTROL_ATTR,
  buildSliderSteps,
  findTargetElement,
  getElementCenter,
  getElementSpotlightRect,
  isAutoPlayControlElement,
  triggerVirtualClick,
  waitForTargetElement,
} from "./domExecutor";
import { AUTO_PLAY_STAGES } from "./stages";

function mockRect(el: Element, rect: Partial<DOMRect>) {
  const full: DOMRect = {
    top: rect.top ?? 100,
    left: rect.left ?? 50,
    width: rect.width ?? 200,
    height: rect.height ?? 40,
    right: (rect.left ?? 50) + (rect.width ?? 200),
    bottom: (rect.top ?? 100) + (rect.height ?? 40),
    x: rect.left ?? 50,
    y: rect.top ?? 100,
    toJSON: () => ({}),
  };
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue(full);
}

describe("domExecutor", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("skips hidden / zero-size elements and finds visible targets", () => {
    const hiddenBtn = document.createElement("button");
    hiddenBtn.setAttribute("data-demo-target", "btn");
    mockRect(hiddenBtn, { width: 0, height: 0 });

    const visibleBtn = document.createElement("button");
    visibleBtn.setAttribute("data-demo-target", "btn");
    mockRect(visibleBtn, { top: 80, left: 120, width: 160, height: 36 });

    document.body.append(hiddenBtn, visibleBtn);

    const found = findTargetElement(['[data-demo-target="btn"]']);
    expect(found).toBe(visibleBtn);

    expect(getElementCenter(visibleBtn)).toEqual({ x: 200, y: 98 });
    const spot = getElementSpotlightRect(visibleBtn, 6);
    expect(spot.top).toBe(74);
    expect(spot.left).toBe(114);
    expect(spot.width).toBe(172);
    expect(spot.height).toBe(48);
  });

  it("waits asynchronously for a target element to mount", async () => {
    const promise = waitForTargetElement(['[data-demo-target="late-node"]'], 1500);

    setTimeout(() => {
      const node = document.createElement("div");
      node.setAttribute("data-demo-target", "late-node");
      mockRect(node, { width: 120, height: 48 });
      document.body.appendChild(node);
    }, 30);

    const el = await promise;
    expect(el).not.toBeNull();
    expect(el?.getAttribute("data-demo-target")).toBe("late-node");
  });

  it("aborts waitForTargetElement cleanly when AbortSignal fires", async () => {
    const controller = new AbortController();
    const promise = waitForTargetElement(
      ['[data-demo-target="never-exists"]'],
      5000,
      controller.signal
    );
    controller.abort();
    const el = await promise;
    expect(el).toBeNull();
  });

  it("detects auto-play control elements via data-demo-autoplay-control", () => {
    const bar = document.createElement("div");
    bar.setAttribute(AUTO_PLAY_CONTROL_ATTR, "true");
    const child = document.createElement("button");
    bar.appendChild(child);

    const outside = document.createElement("button");
    document.body.append(bar, outside);

    expect(isAutoPlayControlElement(child)).toBe(true);
    expect(isAutoPlayControlElement(bar)).toBe(true);
    expect(isAutoPlayControlElement(outside)).toBe(false);
    expect(isAutoPlayControlElement(null)).toBe(false);
  });

  it("dispatches full pointer + mouse + click sequence for virtual clicks", () => {
    const btn = document.createElement("button");
    mockRect(btn, { left: 10, top: 20, width: 100, height: 40 });
    document.body.appendChild(btn);

    const events: string[] = [];
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
      btn.addEventListener(type, (e) => {
        events.push(e.type);
        expect(e.isTrusted).toBe(false);
      });
    }

    triggerVirtualClick(btn);
    expect(events).toEqual(["pointerdown", "mousedown", "pointerup", "mouseup", "click"]);
  });

  it("animates native range slider in step increments, fires input/change, and moves cursor", async () => {
    expect(buildSliderSteps(30, 75, 5)).toEqual([35, 40, 45, 50, 55, 60, 65, 70, 75]);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = "0";
    slider.max = "100";
    slider.step = "5";
    slider.value = "30";
    mockRect(slider, { left: 100, top: 200, width: 200, height: 20 });
    document.body.appendChild(slider);

    const inputValues: string[] = [];
    const changeValues: string[] = [];
    slider.addEventListener("input", () => inputValues.push(slider.value));
    slider.addEventListener("change", () => changeValues.push(slider.value));

    const cursorX: number[] = [];
    const completed = await animateRangeSliderLive(slider, 30, 50, 80, {
      settleMs: 10,
      onCursorMove: (pt) => cursorX.push(pt.x),
    });

    expect(completed).toBe(true);
    expect(slider.value).toBe("50");
    expect(inputValues).toEqual(["35", "40", "45", "50"]);
    expect(changeValues).toEqual(["35", "40", "45", "50"]);
    // Cursor moves strictly rightwards as slider increases
    expect(cursorX.length).toBeGreaterThanOrEqual(5);
    expect(cursorX[cursorX.length - 1]).toBeGreaterThan(cursorX[0]);
  });

  it("jumps range slider in a single step when reducedMotion is enabled", async () => {
    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = "0";
    slider.max = "100";
    slider.step = "5";
    slider.value = "25";
    mockRect(slider, { left: 0, top: 0, width: 200, height: 20 });
    document.body.appendChild(slider);

    const seen: number[] = [];
    const completed = await animateRangeSliderLive(slider, 25, 65, 1000, {
      reducedMotion: true,
      settleMs: 5,
      onStep: (v) => seen.push(v),
    });

    expect(completed).toBe(true);
    expect(slider.value).toBe("65");
    expect(seen).toEqual([65]);
  });

  it("resolves Stage 3 filter chip selectors to ProductsClient chips, never sidebar VI/EN or banner buttons", () => {
    const aside = document.createElement("aside");
    const viBtn = document.createElement("button");
    viBtn.setAttribute("aria-pressed", "true");
    viBtn.textContent = "VI";
    const enBtn = document.createElement("button");
    enBtn.setAttribute("aria-pressed", "false");
    enBtn.textContent = "EN";
    aside.append(viBtn, enBtn);

    const main = document.createElement("main");
    const bannerBtn = document.createElement("button");
    bannerBtn.setAttribute("aria-pressed", "true");
    bannerBtn.textContent = "Auto-Play";
    main.appendChild(bannerBtn);

    const toolbar = document.createElement("div");
    toolbar.className = "flex flex-wrap items-center gap-1.5 sm:gap-2";
    const statusLabels = ["All", "Draft", "Published"];
    for (const label of statusLabels) {
      const b = document.createElement("button");
      b.textContent = label;
      toolbar.appendChild(b);
    }
    const divider = document.createElement("span");
    divider.setAttribute("aria-hidden", "true");
    toolbar.appendChild(divider);

    const chipLabels = ["all", "audit_ready", "pre_audit", "estimate", "draft"];
    const chips: HTMLButtonElement[] = [];
    for (const label of chipLabels) {
      const b = document.createElement("button");
      b.setAttribute("aria-pressed", label === "all" ? "true" : "false");
      b.dataset.chip = label;
      b.textContent = label;
      toolbar.appendChild(b);
      chips.push(b);
    }
    main.appendChild(toolbar);
    document.body.append(aside, main);

    for (const el of [viBtn, enBtn, bannerBtn, ...chips]) {
      mockRect(el, { width: 80, height: 32 });
    }

    const stage3 = AUTO_PLAY_STAGES[2];
    const clickFilter = stage3.actions.find((a) => a.id === "products-click-filter-chip");
    const restoreFilter = stage3.actions.find((a) => a.id === "products-restore-filter-chip");

    const filterTarget = findTargetElement(clickFilter?.selectors);
    const restoreTarget = findTargetElement(restoreFilter?.selectors);

    expect(filterTarget).toBe(chips[3]); // estimate
    expect(filterTarget).not.toBe(enBtn);
    expect(filterTarget).not.toBe(bannerBtn);

    expect(restoreTarget).toBe(chips[0]); // all ("Mọi mức dữ liệu")
    expect(restoreTarget).not.toBe(viBtn);
    expect(restoreTarget).not.toBe(bannerBtn);
  });
});
