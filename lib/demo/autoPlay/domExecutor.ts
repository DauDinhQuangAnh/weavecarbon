import type { CursorPoint, SpotlightRect } from "./types";

export const AUTO_PLAY_CONTROL_ATTR = "data-demo-autoplay-control";

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.hasAttribute("hidden")) return false;
  if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") {
      return false;
    }
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function findTargetElement(
  selectors: readonly string[] | undefined,
  root: ParentNode = document
): HTMLElement | null {
  if (!selectors || selectors.length === 0) return null;
  for (const selector of selectors) {
    if (!selector) continue;
    let matches: NodeListOf<Element>;
    try {
      matches = root.querySelectorAll(selector);
    } catch {
      continue;
    }
    for (let i = 0; i < matches.length; i += 1) {
      const candidate = matches[i];
      if (candidate instanceof HTMLElement && isElementVisible(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

export function waitForTargetElement(
  selectors: readonly string[] | undefined,
  timeoutMs = 4000,
  signal?: AbortSignal,
  root: ParentNode = document
): Promise<HTMLElement | null> {
  if (signal?.aborted) return Promise.resolve(null);
  const immediate = findTargetElement(selectors, root);
  if (immediate) return Promise.resolve(immediate);
  if (!selectors || selectors.length === 0 || timeoutMs <= 0) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    let settled = false;
    let observer: MutationObserver | null = null;
    let pollId: ReturnType<typeof setInterval> | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (pollId !== null) {
        clearInterval(pollId);
        pollId = null;
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (signal) {
        signal.removeEventListener("abort", onAbort);
      }
    };

    const finish = (el: HTMLElement | null) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(el);
    };

    const check = () => {
      if (signal?.aborted) {
        finish(null);
        return;
      }
      const found = findTargetElement(selectors, root);
      if (found) finish(found);
    };

    const onAbort = () => finish(null);

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }

    if (typeof MutationObserver !== "undefined" && root instanceof Node) {
      observer = new MutationObserver(check);
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style", "hidden", "data-state", "aria-pressed"],
      });
    }

    pollId = setInterval(check, 80);
    timeoutId = setTimeout(() => finish(findTargetElement(selectors, root)), timeoutMs);
  });
}

export function getElementSpotlightRect(
  el: HTMLElement,
  padding = 6
): SpotlightRect {
  const rect = el.getBoundingClientRect();
  let borderRadius = 12;
  if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
    const rawRadius = window.getComputedStyle(el).borderRadius;
    const parsed = Number.parseFloat(rawRadius);
    if (Number.isFinite(parsed) && parsed >= 0) {
      borderRadius = Math.min(28, Math.max(6, Math.round(parsed) + 2));
    }
  }
  return {
    top: Math.round(rect.top - padding),
    left: Math.round(rect.left - padding),
    width: Math.round(rect.width + padding * 2),
    height: Math.round(rect.height + padding * 2),
    borderRadius,
  };
}

export function getElementCenter(el: HTMLElement): CursorPoint {
  const rect = el.getBoundingClientRect();
  return {
    x: Math.round(rect.left + rect.width / 2),
    y: Math.round(rect.top + rect.height / 2),
  };
}

export function scrollTargetIntoView(
  el: HTMLElement,
  reducedMotion: boolean
): void {
  if (typeof el.scrollIntoView !== "function") return;
  try {
    el.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "center",
      inline: "nearest",
    });
  } catch {
    el.scrollIntoView();
  }
}

export function isAutoPlayControlElement(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;
  if ("closest" in target && typeof target.closest === "function") {
    return Boolean(target.closest(`[${AUTO_PLAY_CONTROL_ATTR}="true"]`));
  }
  if ("parentElement" in target) {
    const parent = (target as { parentElement?: Element | null }).parentElement;
    return Boolean(parent?.closest(`[${AUTO_PLAY_CONTROL_ATTR}="true"]`));
  }
  return false;
}

export function triggerVirtualClick(el: HTMLElement): void {
  const center = getElementCenter(el);
  const pointerInit: PointerEventInit = {
    bubbles: true,
    cancelable: true,
    button: 0,
    buttons: 1,
    clientX: center.x,
    clientY: center.y,
    pointerId: 1,
    pointerType: "mouse",
    isPrimary: true,
  };
  const mouseInit: MouseEventInit = {
    bubbles: true,
    cancelable: true,
    button: 0,
    buttons: 1,
    clientX: center.x,
    clientY: center.y,
  };

  if (typeof PointerEvent === "function") {
    el.dispatchEvent(new PointerEvent("pointerdown", pointerInit));
  } else {
    el.dispatchEvent(new MouseEvent("pointerdown", mouseInit));
  }
  el.dispatchEvent(new MouseEvent("mousedown", mouseInit));
  if (typeof PointerEvent === "function") {
    el.dispatchEvent(new PointerEvent("pointerup", { ...pointerInit, buttons: 0 }));
  } else {
    el.dispatchEvent(new MouseEvent("pointerup", { ...mouseInit, buttons: 0 }));
  }
  el.dispatchEvent(new MouseEvent("mouseup", { ...mouseInit, buttons: 0 }));
  el.dispatchEvent(new MouseEvent("click", { ...mouseInit, buttons: 0 }));
}

export function setNativeRangeValue(el: HTMLInputElement, value: number): void {
  const descriptor = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value"
  );
  if (descriptor?.set) {
    descriptor.set.call(el, String(value));
  } else {
    el.value = String(value);
  }
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

export function getSliderThumbPoint(
  el: HTMLInputElement,
  value: number
): CursorPoint {
  const min = Number.isFinite(Number(el.min)) && el.min !== "" ? Number(el.min) : 0;
  const max = Number.isFinite(Number(el.max)) && el.max !== "" ? Number(el.max) : 100;
  const clamped = Math.min(max, Math.max(min, value));
  const ratio = max > min ? (clamped - min) / (max - min) : 0;
  const rect = el.getBoundingClientRect();
  const inset = Math.min(8, rect.width / 2);
  const trackWidth = Math.max(0, rect.width - inset * 2);
  return {
    x: Math.round(rect.left + inset + ratio * trackWidth),
    y: Math.round(rect.top + rect.height / 2),
  };
}

export function sleepAbortable(
  ms: number,
  signal?: AbortSignal
): Promise<boolean> {
  if (signal?.aborted) return Promise.resolve(false);
  if (ms <= 0) return Promise.resolve(true);

  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export interface AnimateRangeSliderOptions {
  reducedMotion?: boolean;
  signal?: AbortSignal;
  settleMs?: number;
  onCursorMove?: (point: CursorPoint) => void;
  onStep?: (value: number) => void;
}

export function buildSliderSteps(
  fromVal: number,
  toVal: number,
  stepSize: number
): number[] {
  const safeStep = Number.isFinite(stepSize) && stepSize > 0 ? stepSize : 5;
  if (fromVal === toVal) return [toVal];
  const direction = toVal > fromVal ? 1 : -1;
  const values: number[] = [];
  let current = fromVal;
  while ((direction > 0 && current < toVal) || (direction < 0 && current > toVal)) {
    current = Number((current + direction * safeStep).toFixed(6));
    if ((direction > 0 && current > toVal) || (direction < 0 && current < toVal)) {
      current = toVal;
    }
    values.push(current);
  }
  if (values[values.length - 1] !== toVal) {
    values.push(toVal);
  }
  return values;
}

export async function animateRangeSliderLive(
  el: HTMLInputElement,
  fromVal: number,
  toVal: number,
  durationMs: number,
  opts: AnimateRangeSliderOptions = {}
): Promise<boolean> {
  const {
    reducedMotion = false,
    signal,
    settleMs = 220,
    onCursorMove,
    onStep,
  } = opts;

  if (signal?.aborted) return false;

  const stepSize = Number(el.step) > 0 ? Number(el.step) : 5;
  const steps = buildSliderSteps(fromVal, toVal, stepSize);

  onCursorMove?.(getSliderThumbPoint(el, fromVal));

  if (reducedMotion || durationMs <= 0 || steps.length <= 1) {
    onCursorMove?.(getSliderThumbPoint(el, toVal));
    setNativeRangeValue(el, toVal);
    onStep?.(toVal);
    return sleepAbortable(settleMs, signal);
  }

  const perStepMs = Math.max(16, Math.round(durationMs / steps.length));
  for (const val of steps) {
    if (signal?.aborted) return false;
    onCursorMove?.(getSliderThumbPoint(el, val));
    setNativeRangeValue(el, val);
    onStep?.(val);
    const ok = await sleepAbortable(perStepMs, signal);
    if (!ok) return false;
  }

  return sleepAbortable(settleMs, signal);
}
