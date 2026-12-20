"use client";

import React from "react";
import type { SpotlightRect } from "@/lib/demo/autoPlay/types";

export interface SpotlightMaskProps {
  rect: SpotlightRect | null;
  reducedMotion: boolean;
}

export default function SpotlightMask({ rect, reducedMotion }: SpotlightMaskProps) {
  if (!rect || rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  const left = Math.max(0, rect.left);
  const top = Math.max(0, rect.top);
  const width = Math.max(0, rect.width);
  const height = Math.max(0, rect.height);
  const radius = Math.max(6, rect.borderRadius || 12);

  return (
    <div
      data-no-auto-i18n=""
      data-testid="demo-spotlight-mask"
      data-reduced-motion={reducedMotion ? "true" : "false"}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    >
      {/* Single element paints both the dimmed cutout backdrop and emerald focus ring in lockstep */}
      <div
        data-testid="demo-spotlight-ring"
        className={`pointer-events-none fixed border-2 border-emerald-400 ${
          reducedMotion
            ? ""
            : "transition-[top,left,width,height,border-radius] duration-300 ease-out"
        }`}
        style={{
          top,
          left,
          width,
          height,
          borderRadius: radius,
          boxShadow:
            "0 0 0 4px rgba(16, 185, 129, 0.22), 0 0 24px rgba(16, 185, 129, 0.38), 0 0 0 9999px rgba(15, 23, 42, 0.38)",
        }}
      />
    </div>
  );
}
