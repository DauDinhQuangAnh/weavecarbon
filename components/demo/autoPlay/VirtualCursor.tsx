"use client";

import React, { useSyncExternalStore } from "react";

export interface VirtualCursorProps {
  x: number;
  y: number;
  visible: boolean;
  isDragging?: boolean;
  clickNonce: number;
  reducedMotion: boolean;
  label?: string;
}

const RIGHT_EDGE_FLIP_THRESHOLD_PX = 210;

const subscribeResize = (callback: () => void) => {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("resize", callback, { passive: true });
  return () => window.removeEventListener("resize", callback);
};

const getViewportWidth = (): number =>
  typeof window === "undefined" ? 1440 : window.innerWidth;

const getServerViewportWidth = (): number => 1440;

const CURSOR_KEYFRAMES = `
@keyframes wcDemoRippleOuter {
  0% {
    transform: translate(-50%, -50%) scale(0.32);
    opacity: 0.92;
  }
  100% {
    transform: translate(-50%, -50%) scale(2.45);
    opacity: 0;
  }
}
@keyframes wcDemoRippleInner {
  0% {
    transform: translate(-50%, -50%) scale(0.25);
    opacity: 0.85;
  }
  100% {
    transform: translate(-50%, -50%) scale(1.65);
    opacity: 0;
  }
}
@keyframes wcDemoRippleStatic {
  0% {
    opacity: 0.85;
  }
  100% {
    opacity: 0;
  }
}
@keyframes wcDemoCursorPress {
  0% {
    transform: scale(1);
  }
  35% {
    transform: scale(0.86);
  }
  100% {
    transform: scale(1);
  }
}
`;

export default function VirtualCursor({
  x,
  y,
  visible,
  isDragging = false,
  clickNonce,
  reducedMotion,
  label = "WeaveCarbon AI Demo",
}: VirtualCursorProps) {
  const viewportWidth = useSyncExternalStore(
    subscribeResize,
    getViewportWidth,
    getServerViewportWidth
  );
  const flipBadgeLeft = x > viewportWidth - RIGHT_EDGE_FLIP_THRESHOLD_PX;

  const transition = reducedMotion
    ? "opacity 120ms ease"
    : isDragging
      ? "transform 45ms linear, opacity 160ms ease"
      : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease";

  return (
    <div
      data-no-auto-i18n=""
      data-testid="demo-virtual-cursor"
      data-reduced-motion={reducedMotion ? "true" : "false"}
      data-dragging={isDragging ? "true" : "false"}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[75] will-change-transform"
      style={{
        transform: `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`,
        opacity: visible ? 1 : 0,
        transition,
      }}
    >
      <style>{CURSOR_KEYFRAMES}</style>

      {/* Click ripple rings centered on cursor tip (0, 0) */}
      {clickNonce > 0 ? (
        reducedMotion ? (
          <span
            key={`ripple-static-${clickNonce}`}
            data-testid="demo-cursor-ripple"
            className="pointer-events-none absolute top-0 left-0 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-emerald-400 bg-emerald-400/20"
            style={{
              animation: "wcDemoRippleStatic 260ms ease-out forwards",
            }}
          />
        ) : (
          <React.Fragment key={`ripple-group-${clickNonce}`}>
            <span
              data-testid="demo-cursor-ripple"
              className="pointer-events-none absolute top-0 left-0 h-8 w-8 rounded-full border-2 border-emerald-400 bg-emerald-400/15"
              style={{
                animation: "wcDemoRippleOuter 560ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
              }}
            />
            <span
              className="pointer-events-none absolute top-0 left-0 h-6 w-6 rounded-full border border-emerald-300"
              style={{
                animation: "wcDemoRippleInner 420ms cubic-bezier(0.16, 1, 0.3, 1) 70ms forwards",
              }}
            />
          </React.Fragment>
        )
      ) : null}

      {/* Custom crisp SVG pointer with emerald accent */}
      <div
        key={!reducedMotion && clickNonce > 0 ? `press-${clickNonce}` : "pointer-idle"}
        className="relative origin-top-left"
        style={
          !reducedMotion && clickNonce > 0
            ? { animation: "wcDemoCursorPress 240ms ease-out" }
            : undefined
        }
      >
        <svg
          width="28"
          height="32"
          viewBox="0 0 28 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="block -translate-x-[2px] -translate-y-[2px]"
          style={{
            filter: "drop-shadow(0 6px 14px rgba(15, 23, 42, 0.34))",
          }}
        >
          {/* Outer high-contrast white halo */}
          <path
            d="M2.5 2.5L2.5 23.8L8.1 18.4L12.1 26.4L15.7 24.6L11.7 16.6L19.6 16.6L2.5 2.5Z"
            fill="#0f172a"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Emerald accent inner edge */}
          <path
            d="M3.6 4.7L3.6 21.1L7.8 17.0L11.9 25.0L14.3 23.8L10.3 15.8L16.7 15.8L3.6 4.7Z"
            fill="#0f172a"
            stroke="#10b981"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>

        {/* Compact floating action pill next to pointer; flips left near right viewport edge */}
        {label ? (
          <div
            data-testid="demo-virtual-cursor-badge"
            data-badge-side={flipBadgeLeft ? "left" : "right"}
            className={`absolute top-6 flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/60 bg-slate-950/92 px-2.5 py-1 text-[11px] font-semibold tracking-tight text-white shadow-lg backdrop-blur-md ${
              flipBadgeLeft
                ? "left-0 -translate-x-[calc(100%+8px)]"
                : "left-4"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 ${
                reducedMotion ? "" : "animate-pulse"
              }`}
            />
            <span>{label}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
