"use client";

import React from "react";
import { Compass, Focus } from "lucide-react";
import type { GuidedGoalState } from "@/lib/aiReportsApi";

interface GuidedGoalWidgetProps {
  state: GuidedGoalState | null;
  onChangeGoal: (goalId: string) => void;
  onToggleFocused: (focused: boolean) => void;
}

export default function GuidedGoalWidget({ state, onChangeGoal, onToggleFocused }: GuidedGoalWidgetProps) {
  if (!state) return null;
  return (
    <div className="mx-3 mb-2 rounded-xl border border-border bg-card/80 p-2.5 text-xs">
      <div className="flex items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1 font-semibold text-foreground">
          <Compass className="h-3.5 w-3.5 text-primary" /> Lộ trình mục tiêu
        </span>
        <span className="font-mono text-[11px] font-semibold text-primary">{state.progressPct}%</span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${state.progressPct}%` }} />
      </div>
      <select
        aria-label="Chọn mục tiêu dẫn đường"
        value={state.activeGoal}
        onChange={(e) => onChangeGoal(e.target.value)}
        className="mt-2 h-7 w-full rounded-md border border-input bg-background px-2 text-[11px]"
      >
        {state.availableGoals.map((g) => (
          <option key={g.id} value={g.id}>
            {g.title}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => onToggleFocused(!state.focusedMode)}
        className={`mt-2 flex w-full items-center justify-between rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
          state.focusedMode
            ? "bg-primary/15 text-primary"
            : "bg-muted/60 text-muted-foreground hover:text-foreground"
        }`}
      >
        <span className="inline-flex items-center gap-1">
          <Focus className="h-3 w-3" /> Chế độ tập trung
        </span>
        <span>{state.focusedMode ? "Bật" : "Tắt"}</span>
      </button>
    </div>
  );
}
