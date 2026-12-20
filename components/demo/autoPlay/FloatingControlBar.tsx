"use client";

import React from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Square,
} from "lucide-react";
import {
  AUTO_PLAY_COPY,
  formatStageCounter,
  getPauseReasonMessage,
  pickAutoPlayText,
} from "@/lib/demo/autoPlay/i18n";
import type {
  AutoPlayLang,
  AutoPlayPauseReason,
  AutoPlaySpeed,
  AutoPlayStage,
  AutoPlayStatus,
  BilingualText,
} from "@/lib/demo/autoPlay/types";

export interface FloatingControlBarProps {
  status: AutoPlayStatus;
  pauseReason: AutoPlayPauseReason;
  speed: AutoPlaySpeed;
  lang: AutoPlayLang;
  stages: readonly AutoPlayStage[];
  stageIndex: number;
  completedStages: readonly number[];
  activeCaption: BilingualText | null;
  reducedMotion: boolean;
  hidden?: boolean;
  onPointerEnterBar?: () => void;
  onPointerLeaveBar?: () => void;
  onTogglePlayPause: () => void;
  onReplay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onGoToStage: (index: number) => void;
  onToggleSpeed: () => void;
  onStop: () => void;
}

export default function FloatingControlBar({
  status,
  pauseReason,
  speed,
  lang,
  stages,
  stageIndex,
  completedStages,
  activeCaption,
  reducedMotion,
  hidden = false,
  onPointerEnterBar,
  onPointerLeaveBar,
  onTogglePlayPause,
  onReplay,
  onPrev,
  onNext,
  onGoToStage,
  onToggleSpeed,
  onStop,
}: FloatingControlBarProps) {
  const safeStageIndex = Math.min(Math.max(0, stageIndex), Math.max(0, stages.length - 1));
  const currentStage = stages[safeStageIndex];
  const stageCounter = formatStageCounter(safeStageIndex, stages.length, lang);
  const pauseNotice =
    status === "paused" ? getPauseReasonMessage(pauseReason, lang) : null;

  const isPlaying = status === "playing";
  const isCompleted = status === "completed";
  const speedText =
    speed === 1.5 ? AUTO_PLAY_COPY.speed15x : AUTO_PLAY_COPY.speed1x;

  const playPauseLabel = isCompleted
    ? pickAutoPlayText(AUTO_PLAY_COPY.replayLabel, lang)
    : isPlaying
      ? pickAutoPlayText(AUTO_PLAY_COPY.pauseLabel, lang)
      : status === "paused"
        ? pickAutoPlayText(AUTO_PLAY_COPY.resumeLabel, lang)
        : pickAutoPlayText(AUTO_PLAY_COPY.playLabel, lang);

  const prevLabel = pickAutoPlayText(AUTO_PLAY_COPY.prevStageLabel, lang);
  const nextLabel = pickAutoPlayText(AUTO_PLAY_COPY.nextStageLabel, lang);
  const stopLabel = pickAutoPlayText(AUTO_PLAY_COPY.stopLabel, lang);
  const speedAriaLabel = `${pickAutoPlayText(AUTO_PLAY_COPY.speedLabel, lang)}: ${speedText}`;

  const captionText = isCompleted
    ? pickAutoPlayText(AUTO_PLAY_COPY.completedSubtitle, lang)
    : activeCaption
      ? pickAutoPlayText(activeCaption, lang)
      : currentStage
        ? pickAutoPlayText(currentStage.summary, lang)
        : "";

  return (
    <section
      role="region"
      aria-label={pickAutoPlayText(AUTO_PLAY_COPY.controlBarAriaLabel, lang)}
      aria-hidden={hidden || undefined}
      data-demo-autoplay-control="true"
      data-no-auto-i18n=""
      data-testid="demo-autoplay-control-bar"
      data-status={status}
      data-auto-hidden={hidden ? "true" : "false"}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      onPointerEnter={onPointerEnterBar}
      onPointerLeave={onPointerLeaveBar}
      className={`fixed bottom-4 left-1/2 z-[76] w-[min(94vw,680px)] -translate-x-1/2 rounded-2xl border border-emerald-400/30 bg-slate-950/92 px-3.5 py-2.5 text-white shadow-[0_20px_50px_-15px_rgba(15,23,42,0.7)] backdrop-blur-xl sm:px-4 sm:py-3 lg:left-[calc(50%+8rem)] ${
        reducedMotion ? "" : "transition-[opacity,transform] duration-300 ease-out"
      } ${
        hidden
          ? "pointer-events-none translate-y-4 opacity-0"
          : "translate-y-0 opacity-100"
      }`}
    >
      {/* Top narration strip */}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              data-testid="demo-autoplay-stage-counter"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200"
            >
              {isCompleted ? (
                <CheckCircle2 className="h-3 w-3 text-emerald-300" />
              ) : (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPlaying
                      ? `bg-emerald-400 ${reducedMotion ? "" : "animate-pulse"}`
                      : "bg-amber-400"
                  }`}
                />
              )}
              <span>{stageCounter}</span>
            </span>

            <h2
              data-testid="demo-autoplay-stage-title"
              className="truncate text-xs font-semibold text-white sm:text-sm"
            >
              {isCompleted
                ? pickAutoPlayText(AUTO_PLAY_COPY.completedTitle, lang)
                : currentStage
                  ? pickAutoPlayText(currentStage.title, lang)
                  : ""}
            </h2>

            {reducedMotion ? (
              <span className="hidden shrink-0 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-200 sm:inline-flex">
                {pickAutoPlayText(AUTO_PLAY_COPY.reducedMotionBadge, lang)}
              </span>
            ) : null}
          </div>

          {/* Stage progress indicator: clickable dots (<= 10 stages) or progress bar + jump selector (> 10 stages) */}
          {stages.length <= 10 ? (
            <div
              className="flex shrink-0 items-center gap-1.5"
              role="group"
              aria-label={pickAutoPlayText(AUTO_PLAY_COPY.stagePrefix, lang)}
            >
              {stages.map((stage, idx) => {
                const isCurrent = idx === safeStageIndex && !isCompleted;
                const isDone = isCompleted || completedStages.includes(idx);
                const stageTitle = pickAutoPlayText(stage.title, lang);
                const dotLabel = `${formatStageCounter(idx, stages.length, lang)} — ${stageTitle}`;

                return (
                  <button
                    key={stage.id}
                    type="button"
                    data-testid={`demo-autoplay-stage-dot-${idx}`}
                    aria-label={dotLabel}
                    aria-current={isCurrent ? "step" : undefined}
                    title={dotLabel}
                    onClick={() => onGoToStage(idx)}
                    className={`h-2 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                      isCurrent
                        ? "w-6 bg-emerald-400"
                        : isDone
                          ? "w-2.5 bg-emerald-400/75 hover:bg-emerald-300"
                          : "w-2.5 bg-white/25 hover:bg-white/45"
                    }`}
                  />
                );
              })}
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              <div
                data-testid="demo-autoplay-progress-bar"
                className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-white/15 sm:block"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-emerald-400 transition-[width] duration-300 ease-out"
                  style={{
                    width: `${Math.round(((safeStageIndex + 1) / stages.length) * 100)}%`,
                  }}
                />
              </div>
              <select
                data-testid="demo-autoplay-stage-select"
                aria-label={pickAutoPlayText(AUTO_PLAY_COPY.stagePrefix, lang)}
                value={safeStageIndex}
                onChange={(e) => onGoToStage(Number(e.target.value))}
                className="h-7 max-w-[165px] cursor-pointer truncate rounded-lg border border-white/15 bg-slate-900/95 px-2 text-[11px] font-medium text-emerald-100 outline-none hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                {stages.map((stage, idx) => (
                  <option
                    key={stage.id}
                    value={idx}
                    className="bg-slate-950 text-white"
                  >
                    {idx + 1}. {pickAutoPlayText(stage.title, lang)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <p
          data-testid="demo-autoplay-caption"
          className="line-clamp-2 text-xs leading-relaxed text-slate-200/95"
          aria-live="polite"
        >
          {captionText}
        </p>

        {pauseNotice ? (
          <div
            data-testid="demo-autoplay-pause-notice"
            className="flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
            <span>{pauseNotice}</span>
          </div>
        ) : null}
      </div>

      {/* Bottom controls row */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="demo-autoplay-prev"
            aria-label={prevLabel}
            title={prevLabel}
            disabled={safeStageIndex <= 0}
            onClick={onPrev}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            data-testid="demo-autoplay-play-pause"
            aria-label={playPauseLabel}
            onClick={isCompleted ? onReplay : onTogglePlayPause}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-600 px-3 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-500"
          >
            {isCompleted ? (
              <RotateCcw className="h-3.5 w-3.5" />
            ) : isPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            <span>{playPauseLabel}</span>
          </button>

          <button
            type="button"
            data-testid="demo-autoplay-next"
            aria-label={nextLabel}
            title={nextLabel}
            disabled={safeStageIndex >= stages.length - 1}
            onClick={onNext}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="demo-autoplay-speed"
            aria-label={speedAriaLabel}
            title={speedAriaLabel}
            onClick={onToggleSpeed}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-semibold tabular-nums text-emerald-200 transition-colors hover:bg-white/20"
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>{speedText}</span>
          </button>

          <button
            type="button"
            data-testid="demo-autoplay-stop"
            aria-label={stopLabel}
            title={stopLabel}
            onClick={onStop}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/20 px-2.5 text-xs font-semibold text-rose-100 transition-colors hover:bg-rose-500/35"
          >
            <Square className="h-3 w-3 fill-current" />
            <span>{stopLabel}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
