"use client";

import React, { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppLanguage } from "@/lib/i18n/appLanguage";
import {
  AUTO_PLAY_COPY,
  AUTO_PLAY_STAGES,
  animateRangeSliderLive,
  autoPlayReducer,
  createInitialAutoPlayState,
  formatStageCounter,
  getAutoPlayStage,
  getElementCenter,
  getElementSpotlightRect,
  getSliderThumbPoint,
  isAutoPlayControlElement,
  pickAutoPlayText,
  scaleDurationMs,
  scrollTargetIntoView,
  sleepAbortable,
  toggleSpeed,
  triggerVirtualClick,
  waitForTargetElement,
  type AutoPlaySpeed,
  type AutoPlayStatus,
  type CursorPoint,
  type SpotlightRect,
} from "@/lib/demo/autoPlay";
import { useOptionalDemoAutoPlay } from "./DemoAutoPlayContext";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import VirtualCursor from "./VirtualCursor";
import SpotlightMask from "./SpotlightMask";
import SpotlightCaption from "./SpotlightCaption";
import FloatingControlBar from "./FloatingControlBar";

export const CONTROL_BAR_AUTO_HIDE_MS = 7000;

export interface DemoAutoPlayOverlayProps {
  onClose?: () => void;
  initialStageIndex?: number;
}

function normalizeRoute(route: string | null | undefined): string {
  if (!route) return "";
  return route.replace(/\/+$/, "") || "/";
}

function createStartingState(initialStageIndex: number) {
  return autoPlayReducer(createInitialAutoPlayState(1), {
    type: "PLAY",
    stageIndex: initialStageIndex,
  });
}

export default function DemoAutoPlayOverlay({
  onClose,
  initialStageIndex = 0,
}: DemoAutoPlayOverlayProps) {
  const router = useRouter();
  const pathname = usePathname();
  const lang = useAppLanguage();
  const reducedMotion = usePrefersReducedMotion();
  const autoPlayContext = useOptionalDemoAutoPlay();

  const [state, dispatch] = useReducer(
    autoPlayReducer,
    initialStageIndex,
    createStartingState
  );
  const [runNonce, setRunNonce] = useState(0);
  const [cursorPoint, setCursorPoint] = useState<CursorPoint>(() => ({
    x: typeof window !== "undefined" ? Math.round(window.innerWidth * 0.5) : 320,
    y: typeof window !== "undefined" ? Math.round(window.innerHeight * 0.35) : 200,
  }));
  const [cursorVisible, setCursorVisible] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [clickNonce, setClickNonce] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);
  const [idleHidden, setIdleHidden] = useState(false);
  const [barHovered, setBarHovered] = useState(false);
  const [interactionNonce, setInteractionNonce] = useState(0);

  const revealControlBar = useCallback(() => {
    setIdleHidden(false);
    setInteractionNonce((n) => n + 1);
  }, []);

  const statusRef = useRef<AutoPlayStatus>(state.status);
  const speedRef = useRef<AutoPlaySpeed>(state.speed);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const routerRef = useRef(router);
  const pathnameRef = useRef<string>(normalizeRoute(pathname));
  const resumeActionIndexRef = useRef<number>(0);
  const activeTargetElRef = useRef<HTMLElement | null>(null);
  const routeWaitersRef = useRef<Array<() => void>>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Keep live refs updated for async runner & global capture listeners
  useEffect(() => {
    statusRef.current = state.status;
    autoPlayContext?.setIsPlaying(state.status === "playing");
  }, [state.status, autoPlayContext]);

  useEffect(() => {
    speedRef.current = state.speed;
  }, [state.speed]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  // Notify route waiters whenever Next.js pathname settles on the target route
  useEffect(() => {
    pathnameRef.current = normalizeRoute(pathname);
    if (routeWaitersRef.current.length > 0) {
      const pending = routeWaitersRef.current.splice(0, routeWaitersRef.current.length);
      pending.forEach((notify) => notify());
    }
  }, [pathname]);

  const abortActiveRun = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const handleStop = useCallback(() => {
    abortActiveRun();
    activeTargetElRef.current = null;
    resumeActionIndexRef.current = 0;
    setIsDragging(false);
    setSpotlightRect(null);
    setCursorVisible(false);
    dispatch({ type: "STOP" });
    autoPlayContext?.stopAutoPlay();
    onClose?.();
  }, [abortActiveRun, autoPlayContext, onClose]);

  const handleTogglePlayPause = useCallback(() => {
    revealControlBar();
    if (statusRef.current === "playing") {
      abortActiveRun();
      setIsDragging(false);
      dispatch({ type: "PAUSE", reason: "manual" });
      return;
    }
    dispatch({ type: "RESUME" });
  }, [abortActiveRun, revealControlBar]);

  const handleReplay = useCallback(() => {
    revealControlBar();
    abortActiveRun();
    activeTargetElRef.current = null;
    resumeActionIndexRef.current = 0;
    setIsDragging(false);
    setSpotlightRect(null);
    dispatch({ type: "PLAY", stageIndex: 0 });
    setRunNonce((n) => n + 1);
  }, [abortActiveRun, revealControlBar]);

  const handlePrev = useCallback(() => {
    revealControlBar();
    abortActiveRun();
    activeTargetElRef.current = null;
    resumeActionIndexRef.current = 0;
    setIsDragging(false);
    setSpotlightRect(null);
    dispatch({ type: "PREV_STAGE" });
    setRunNonce((n) => n + 1);
  }, [abortActiveRun, revealControlBar]);

  const handleNext = useCallback(() => {
    revealControlBar();
    abortActiveRun();
    activeTargetElRef.current = null;
    resumeActionIndexRef.current = 0;
    setIsDragging(false);
    setSpotlightRect(null);
    dispatch({ type: "NEXT_STAGE", totalStages: AUTO_PLAY_STAGES.length });
    setRunNonce((n) => n + 1);
  }, [abortActiveRun, revealControlBar]);

  const handleGoToStage = useCallback(
    (targetStageIndex: number) => {
      revealControlBar();
      abortActiveRun();
      activeTargetElRef.current = null;
      resumeActionIndexRef.current = 0;
      setIsDragging(false);
      setSpotlightRect(null);
      dispatch({
        type: "GO_TO_STAGE",
        stageIndex: targetStageIndex,
        totalStages: AUTO_PLAY_STAGES.length,
      });
      setRunNonce((n) => n + 1);
    },
    [abortActiveRun, revealControlBar]
  );

  const handleToggleSpeed = useCallback(() => {
    revealControlBar();
    dispatch({ type: "SET_SPEED", speed: toggleSpeed(speedRef.current) });
  }, [revealControlBar]);

  // Wait for Next.js router navigation to reach the stage route
  const waitForRoute = useCallback(
    (expectedRoute: string, signal: AbortSignal, timeoutMs = 5000): Promise<boolean> => {
      const normalizedTarget = normalizeRoute(expectedRoute);
      if (signal.aborted) return Promise.resolve(false);
      if (pathnameRef.current === normalizedTarget) return Promise.resolve(true);

      return new Promise((resolve) => {
        let settled = false;

        const finish = (ok: boolean) => {
          if (settled) return;
          settled = true;
          clearTimeout(timerId);
          signal.removeEventListener("abort", onAbort);
          const idx = routeWaitersRef.current.indexOf(checkRoute);
          if (idx >= 0) routeWaitersRef.current.splice(idx, 1);
          resolve(ok);
        };

        const checkRoute = () => {
          if (signal.aborted) {
            finish(false);
            return;
          }
          if (pathnameRef.current === normalizedTarget) {
            finish(true);
          }
        };

        const onAbort = () => finish(false);

        routeWaitersRef.current.push(checkRoute);
        signal.addEventListener("abort", onAbort, { once: true });
        const timerId = setTimeout(() => finish(!signal.aborted), timeoutMs);
      });
    },
    []
  );

  // Dynamically re-track spotlighted element on scroll & resize (rAF-throttled)
  useEffect(() => {
    let rafId = 0;

    const refreshSpotlight = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = activeTargetElRef.current;
        if (!el || !el.isConnected) return;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        setSpotlightRect(getElementSpotlightRect(el));
      });
    };

    window.addEventListener("scroll", refreshSpotlight, { capture: true, passive: true });
    window.addEventListener("resize", refreshSpotlight, { passive: true });

    return () => {
      window.removeEventListener("scroll", refreshSpotlight, { capture: true });
      window.removeEventListener("resize", refreshSpotlight);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  // Auto-hide the floating control bar after 7s of no screen interaction while playing
  useEffect(() => {
    if (state.status !== "playing" || barHovered) {
      return;
    }

    const timerId = window.setTimeout(() => {
      setIdleHidden(true);
    }, CONTROL_BAR_AUTO_HIDE_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [state.status, barHovered, interactionNonce]);

  // Auto-pause on real user interaction (trusted outside pointerdown or Escape key)
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!event.isTrusted) return;
      revealControlBar();

      if (statusRef.current !== "playing") return;
      if (isAutoPlayControlElement(event.target)) return;

      abortActiveRun();
      setIsDragging(false);
      dispatch({ type: "PAUSE", reason: "user_click" });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.isTrusted) return;
      if (event.key !== "Escape") return;
      revealControlBar();

      if (statusRef.current === "playing") {
        event.preventDefault();
        event.stopPropagation();
        abortActiveRun();
        setIsDragging(false);
        dispatch({ type: "PAUSE", reason: "escape" });
        return;
      }

      if (statusRef.current === "paused") {
        event.preventDefault();
        event.stopPropagation();
        handleStop();
      }
    };

    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    window.addEventListener("keydown", onKeyDown, { capture: true });

    return () => {
      window.removeEventListener("pointerdown", onPointerDown, { capture: true });
      window.removeEventListener("keydown", onKeyDown, { capture: true });
    };
  }, [abortActiveRun, handleStop, revealControlBar]);

  // Ensure clean teardown on unmount
  useEffect(() => {
    return () => {
      abortActiveRun();
      activeTargetElRef.current = null;
      autoPlayContext?.setIsPlaying(false);
    };
  }, [abortActiveRun, autoPlayContext]);

  // Main 6-stage sequential orchestrator
  useEffect(() => {
    if (state.status !== "playing") {
      return;
    }

    const stage = getAutoPlayStage(state.stageIndex);
    if (!stage) {
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const { signal } = controller;

    const runStage = async () => {
      await Promise.resolve();
      if (signal.aborted) return;

      // 1. Navigate to the stage route if needed
      if (pathnameRef.current !== normalizeRoute(stage.route)) {
        activeTargetElRef.current = null;
        setSpotlightRect(null);
        routerRef.current.push(stage.route);
        const arrived = await waitForRoute(stage.route, signal, 5000);
        if (!arrived || signal.aborted) return;

        const settleOk = await sleepAbortable(
          scaleDurationMs(320, speedRef.current, reducedMotionRef.current),
          signal
        );
        if (!settleOk || signal.aborted) return;
      }

      // 2. Run actions from resumeActionIndexRef onwards
      const startIndex = Math.min(
        Math.max(0, resumeActionIndexRef.current),
        Math.max(0, stage.actions.length - 1)
      );

      for (let i = startIndex; i < stage.actions.length; i += 1) {
        if (signal.aborted) return;
        const action = stage.actions[i];
        resumeActionIndexRef.current = i;
        dispatch({
          type: "SET_ACTION",
          actionIndex: i,
          label: action.label ?? null,
          caption: action.caption,
        });

        if (action.type === "wait") {
          const waited = await sleepAbortable(
            scaleDurationMs(action.durationMs, speedRef.current, reducedMotionRef.current),
            signal
          );
          if (!waited || signal.aborted) return;
          continue;
        }

        const target = await waitForTargetElement(
          action.selectors,
          action.waitTimeoutMs ?? 4500,
          signal
        );
        if (signal.aborted) return;

        if (!target) {
          // Gracefully skip missing targets (optional or delayed elements)
          continue;
        }

        activeTargetElRef.current = target;
        scrollTargetIntoView(target, reducedMotionRef.current);

        if (!reducedMotionRef.current) {
          const scrollSettled = await sleepAbortable(240, signal);
          if (!scrollSettled || signal.aborted) return;
        }

        if (!target.isConnected) continue;

        setSpotlightRect(getElementSpotlightRect(target));
        setCursorVisible(true);

        if (action.type === "spotlight" || action.type === "wait-for-target") {
          setCursorPoint(getElementCenter(target));
          const held = await sleepAbortable(
            scaleDurationMs(action.durationMs, speedRef.current, reducedMotionRef.current),
            signal
          );
          if (!held || signal.aborted) return;
          continue;
        }

        if (action.type === "click") {
          setCursorPoint(getElementCenter(target));
          const arrivalMs = reducedMotionRef.current
            ? 40
            : scaleDurationMs(440, speedRef.current, false);
          const arrived = await sleepAbortable(arrivalMs, signal);
          if (!arrived || signal.aborted) return;

          if (target.isConnected) {
            setSpotlightRect(getElementSpotlightRect(target));
            setCursorPoint(getElementCenter(target));
            setClickNonce((n) => n + 1);
            triggerVirtualClick(target);
          }

          const held = await sleepAbortable(
            scaleDurationMs(action.durationMs, speedRef.current, reducedMotionRef.current),
            signal
          );
          if (!held || signal.aborted) return;
          continue;
        }

        if (action.type === "drag-slider") {
          if (target instanceof HTMLInputElement) {
            const fallbackFrom = Number.isFinite(Number(target.value))
              ? Number(target.value)
              : 0;
            const fromVal = action.sliderFrom ?? fallbackFrom;
            const toVal = action.sliderTo ?? fromVal;

            setCursorPoint(getSliderThumbPoint(target, fromVal));
            const arrivalMs = reducedMotionRef.current
              ? 40
              : scaleDurationMs(400, speedRef.current, false);
            const arrived = await sleepAbortable(arrivalMs, signal);
            if (!arrived || signal.aborted) return;

            setClickNonce((n) => n + 1);
            setIsDragging(true);
            try {
              const dragged = await animateRangeSliderLive(
                target,
                fromVal,
                toVal,
                scaleDurationMs(
                  action.durationMs,
                  speedRef.current,
                  reducedMotionRef.current
                ),
                {
                  reducedMotion: reducedMotionRef.current,
                  signal,
                  settleMs: scaleDurationMs(
                    260,
                    speedRef.current,
                    reducedMotionRef.current
                  ),
                  onCursorMove: (pt) => {
                    setCursorPoint(pt);
                  },
                }
              );
              if (!dragged || signal.aborted) return;
            } finally {
              setIsDragging(false);
            }
          } else {
            setCursorPoint(getElementCenter(target));
            const held = await sleepAbortable(
              scaleDurationMs(action.durationMs, speedRef.current, reducedMotionRef.current),
              signal
            );
            if (!held || signal.aborted) return;
          }
        }
      }

      if (signal.aborted) return;

      // 3. Advance to next stage or finish cleanly on Stage 6
      resumeActionIndexRef.current = 0;
      if (state.stageIndex + 1 < AUTO_PLAY_STAGES.length) {
        dispatch({ type: "NEXT_STAGE", totalStages: AUTO_PLAY_STAGES.length });
      } else {
        activeTargetElRef.current = null;
        setSpotlightRect(null);
        setCursorVisible(false);
        dispatch({ type: "COMPLETE", totalStages: AUTO_PLAY_STAGES.length });
      }
    };

    void runStage();

    return () => {
      controller.abort();
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    };
  }, [state.status, state.stageIndex, runNonce, waitForRoute]);

  const showSpotlight = state.status === "playing" || state.status === "paused";
  const showCursor = state.status === "playing" && cursorVisible;
  const isControlBarHidden =
    state.status === "playing" && idleHidden && !barHovered;
  const cursorLabel = pickAutoPlayText(AUTO_PLAY_COPY.virtualCursorBadge, lang);
  const currentStage = getAutoPlayStage(state.stageIndex);
  const spotlightStageCounter = formatStageCounter(
    state.stageIndex,
    AUTO_PLAY_STAGES.length,
    lang
  );
  const spotlightTitle = state.activeLabel
    ? pickAutoPlayText(state.activeLabel, lang)
    : currentStage
      ? pickAutoPlayText(currentStage.title, lang)
      : "";
  const spotlightBody = state.activeCaption
    ? pickAutoPlayText(state.activeCaption, lang)
    : currentStage
      ? pickAutoPlayText(currentStage.summary, lang)
      : "";

  return (
    <div
      data-no-auto-i18n=""
      data-testid="demo-autoplay-overlay"
      data-reduced-motion={reducedMotion ? "true" : "false"}
      data-status={state.status}
    >
      <SpotlightMask
        rect={showSpotlight ? spotlightRect : null}
        reducedMotion={reducedMotion}
      />

      <SpotlightCaption
        rect={showSpotlight ? spotlightRect : null}
        stageCounter={spotlightStageCounter}
        label={spotlightTitle}
        caption={spotlightBody}
        visible={showSpotlight}
        controlBarVisible={!isControlBarHidden}
        reducedMotion={reducedMotion}
      />

      <VirtualCursor
        x={cursorPoint.x}
        y={cursorPoint.y}
        visible={showCursor}
        isDragging={isDragging}
        clickNonce={clickNonce}
        reducedMotion={reducedMotion}
        label={cursorLabel}
      />

      <FloatingControlBar
        status={state.status}
        pauseReason={state.pauseReason}
        speed={state.speed}
        lang={lang}
        stages={AUTO_PLAY_STAGES}
        stageIndex={state.stageIndex}
        completedStages={state.completedStages}
        activeCaption={state.activeCaption}
        reducedMotion={reducedMotion}
        hidden={isControlBarHidden}
        onPointerEnterBar={() => setBarHovered(true)}
        onPointerLeaveBar={() => setBarHovered(false)}
        onTogglePlayPause={handleTogglePlayPause}
        onReplay={handleReplay}
        onPrev={handlePrev}
        onNext={handleNext}
        onGoToStage={handleGoToStage}
        onToggleSpeed={handleToggleSpeed}
        onStop={handleStop}
      />
    </div>
  );
}
