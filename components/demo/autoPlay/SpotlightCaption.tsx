"use client";

import React, { useSyncExternalStore } from "react";
import { Sparkles } from "lucide-react";
import type { SpotlightRect } from "@/lib/demo/autoPlay/types";

export type CalloutPlacement = "below" | "above" | "right" | "left" | "corner";

export interface CalloutPosition {
  top: number;
  left: number;
  width: number;
  placement: CalloutPlacement;
}

export interface SpotlightCaptionProps {
  rect: SpotlightRect | null;
  stageCounter: string;
  label: string;
  caption: string;
  visible: boolean;
  controlBarVisible: boolean;
  reducedMotion: boolean;
}

const CARD_ESTIMATED_HEIGHT = 104;
const CARD_GAP = 14;

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Computes a clean viewport-clamped position adjacent to the spotlighted element
 * without covering the target or colliding with the sidebar / floating control bar.
 */
export function computeCalloutPosition(
  rect: SpotlightRect,
  viewportWidth: number,
  viewportHeight: number,
  controlBarVisible: boolean
): CalloutPosition {
  const width = Math.min(340, Math.max(220, viewportWidth - 32));
  const minLeft = viewportWidth >= 1024 ? 272 : 16;
  const maxLeft = Math.max(minLeft, viewportWidth - width - 16);
  const minTop = 76;
  const maxBottom = controlBarVisible ? viewportHeight - 156 : viewportHeight - 20;

  const centeredLeft = clamp(
    rect.left + rect.width / 2 - width / 2,
    minLeft,
    maxLeft
  );
  const centeredTop = clamp(
    rect.top + rect.height / 2 - CARD_ESTIMATED_HEIGHT / 2,
    minTop,
    Math.max(minTop, maxBottom - CARD_ESTIMATED_HEIGHT)
  );

  // 1. Below spotlighted element
  const belowTop = rect.top + rect.height + CARD_GAP;
  if (belowTop + CARD_ESTIMATED_HEIGHT <= maxBottom) {
    return {
      top: Math.round(Math.max(minTop, belowTop)),
      left: Math.round(centeredLeft),
      width,
      placement: "below",
    };
  }

  // 2. Above spotlighted element
  const aboveTop = rect.top - CARD_ESTIMATED_HEIGHT - CARD_GAP;
  if (aboveTop >= minTop) {
    return {
      top: Math.round(aboveTop),
      left: Math.round(centeredLeft),
      width,
      placement: "above",
    };
  }

  // 3. Right of spotlighted element
  const rightLeft = rect.left + rect.width + CARD_GAP;
  if (rightLeft + width <= viewportWidth - 16) {
    return {
      top: Math.round(centeredTop),
      left: Math.round(rightLeft),
      width,
      placement: "right",
    };
  }

  // 4. Left of spotlighted element
  const leftLeft = rect.left - width - CARD_GAP;
  if (leftLeft >= minLeft) {
    return {
      top: Math.round(centeredTop),
      left: Math.round(leftLeft),
      width,
      placement: "left",
    };
  }

  // 5. Fallback for large full-viewport targets (e.g. report preview dialog):
  // dock neatly at the top-right so header title (top-left) and main content remain clear.
  return {
    top: 18,
    left: Math.round(maxLeft),
    width,
    placement: "corner",
  };
}

function subscribeViewport(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("resize", callback, { passive: true });
  return () => window.removeEventListener("resize", callback);
}

function getViewportSnapshot(): string {
  if (typeof window === "undefined") return "1440x900";
  return `${window.innerWidth}x${window.innerHeight}`;
}

function getServerViewportSnapshot(): string {
  return "1440x900";
}

export default function SpotlightCaption({
  rect,
  stageCounter,
  label,
  caption,
  visible,
  controlBarVisible,
  reducedMotion,
}: SpotlightCaptionProps) {
  const viewportKey = useSyncExternalStore(
    subscribeViewport,
    getViewportSnapshot,
    getServerViewportSnapshot
  );

  if (!visible || !rect || rect.width <= 0 || rect.height <= 0 || (!label && !caption)) {
    return null;
  }

  const [rawW, rawH] = viewportKey.split("x");
  const viewportWidth = Number(rawW) || 1440;
  const viewportHeight = Number(rawH) || 900;
  const pos = computeCalloutPosition(
    rect,
    viewportWidth,
    viewportHeight,
    controlBarVisible
  );

  return (
    <aside
      aria-live="polite"
      data-no-auto-i18n=""
      data-testid="demo-spotlight-caption"
      data-placement={pos.placement}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      className={`pointer-events-none fixed z-[73] rounded-2xl border border-emerald-400/45 bg-slate-950/92 px-3.5 py-2.5 text-white shadow-[0_18px_40px_-12px_rgba(15,23,42,0.78)] backdrop-blur-xl ${
        reducedMotion
          ? ""
          : "transition-[top,left,opacity] duration-300 ease-out"
      }`}
      style={{
        top: pos.top,
        left: pos.left,
        width: pos.width,
      }}
    >
      <div className="flex items-center gap-1.5">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
          <Sparkles className="h-2.5 w-2.5 text-emerald-300" />
          <span>{stageCounter}</span>
        </span>
        {label ? (
          <p
            data-testid="demo-spotlight-caption-title"
            className="truncate text-xs font-semibold text-white"
          >
            {label}
          </p>
        ) : null}
      </div>
      {caption ? (
        <p
          data-testid="demo-spotlight-caption-body"
          className="mt-1 text-xs leading-relaxed text-slate-200/95"
        >
          {caption}
        </p>
      ) : null}
    </aside>
  );
}
