"use client";

import React, { useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";

interface DemoModeBannerProps {
  mode: "b2b" | "b2c";
  onReset: () => void | Promise<void>;
  variant?: "bar" | "inline";
}

export default function DemoModeBanner({
  mode,
  onReset,
  variant = "bar",
}: DemoModeBannerProps) {
  const [resetting, setResetting] = useState(false);

  const handleReset = async () => {
    if (resetting) return;
    setResetting(true);
    try {
      await onReset();
    } finally {
      setResetting(false);
    }
  };

  const containerClassName =
    variant === "inline"
      ? "mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/90 bg-amber-50/95 px-3 py-2 text-xs text-amber-950 shadow-xs sm:px-4"
      : "relative z-40 flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50/95 px-3 py-1.5 text-xs text-amber-950 sm:px-4";

  return (
    <div role="status" className={containerClassName}>
      <div className="flex min-w-0 items-center gap-1.5">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" />
        <span className="font-semibold">
          {mode === "b2b" ? "Chế độ Demo B2B cục bộ" : "Chế độ Demo B2C cục bộ"}
        </span>
        <span className="hidden text-amber-800 sm:inline">
          — Mọi thay đổi chỉ lưu tạm trên trình duyệt (cache phiên), không ảnh hưởng hệ thống thật.
        </span>
      </div>
      <button
        type="button"
        onClick={() => void handleReset()}
        disabled={resetting}
        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-900 shadow-xs transition-colors hover:bg-amber-100 disabled:opacity-60"
      >
        <RotateCcw className={`h-3 w-3 ${resetting ? "animate-spin" : ""}`} />
        {resetting ? "Đang khôi phục..." : "Khôi phục dữ liệu mẫu"}
      </button>
    </div>
  );
}
