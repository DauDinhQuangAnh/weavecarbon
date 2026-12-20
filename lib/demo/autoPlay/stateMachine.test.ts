import { describe, expect, it } from "vitest";
import {
  autoPlayReducer,
  createInitialAutoPlayState,
  scaleDurationMs,
  toggleSpeed,
} from "./stateMachine";

describe("autoPlay stateMachine", () => {
  it("creates idle initial state with configurable speed", () => {
    const initial = createInitialAutoPlayState();
    expect(initial).toEqual({
      status: "idle",
      pauseReason: null,
      speed: 1,
      stageIndex: 0,
      actionIndex: 0,
      activeLabel: null,
      activeCaption: null,
      completedStages: [],
    });

    const fast = createInitialAutoPlayState(1.5);
    expect(fast.speed).toBe(1.5);
  });

  it("toggles speed between 1x and 1.5x and scales durations", () => {
    expect(toggleSpeed(1)).toBe(1.5);
    expect(toggleSpeed(1.5)).toBe(1);

    expect(scaleDurationMs(1500, 1, false)).toBe(1500);
    expect(scaleDurationMs(1500, 1.5, false)).toBe(1000);
    expect(scaleDurationMs(1500, 1, true)).toBeLessThan(1500);
    expect(scaleDurationMs(1500, 1.5, true)).toBeLessThan(1000);
    expect(scaleDurationMs(0, 1, false)).toBe(0);
    expect(scaleDurationMs(-100, 1, true)).toBe(0);
  });

  it("handles PLAY, PAUSE (with reason), RESUME, and STOP transitions", () => {
    const s0 = createInitialAutoPlayState();
    const playing = autoPlayReducer(s0, { type: "PLAY" });
    expect(playing.status).toBe("playing");
    expect(playing.pauseReason).toBeNull();
    expect(playing.stageIndex).toBe(0);

    const pausedClick = autoPlayReducer(playing, {
      type: "PAUSE",
      reason: "user_click",
    });
    expect(pausedClick.status).toBe("paused");
    expect(pausedClick.pauseReason).toBe("user_click");

    // Pausing while already paused is a no-op
    const stillPaused = autoPlayReducer(pausedClick, {
      type: "PAUSE",
      reason: "escape",
    });
    expect(stillPaused.pauseReason).toBe("user_click");

    const resumed = autoPlayReducer(pausedClick, { type: "RESUME" });
    expect(resumed.status).toBe("playing");
    expect(resumed.pauseReason).toBeNull();

    const pausedEsc = autoPlayReducer(resumed, {
      type: "PAUSE",
      reason: "escape",
    });
    expect(pausedEsc.pauseReason).toBe("escape");

    const fastSpeed = autoPlayReducer(pausedEsc, { type: "SET_SPEED", speed: 1.5 });
    const stopped = autoPlayReducer(fastSpeed, { type: "STOP" });
    expect(stopped.status).toBe("idle");
    expect(stopped.stageIndex).toBe(0);
    expect(stopped.speed).toBe(1.5);
  });

  it("handles NEXT_STAGE, PREV_STAGE, GO_TO_STAGE, SET_ACTION, and COMPLETE", () => {
    let state = autoPlayReducer(createInitialAutoPlayState(), { type: "PLAY" });
    state = autoPlayReducer(state, {
      type: "SET_ACTION",
      actionIndex: 2,
      caption: { vi: "Đang chạy", en: "Running" },
    });
    expect(state.actionIndex).toBe(2);
    expect(state.activeCaption?.en).toBe("Running");

    state = autoPlayReducer(state, { type: "NEXT_STAGE", totalStages: 6 });
    expect(state.stageIndex).toBe(1);
    expect(state.actionIndex).toBe(0);
    expect(state.activeCaption).toBeNull();
    expect(state.completedStages).toEqual([0]);

    state = autoPlayReducer(state, { type: "PREV_STAGE" });
    expect(state.stageIndex).toBe(0);

    state = autoPlayReducer(state, { type: "PREV_STAGE" });
    expect(state.stageIndex).toBe(0);

    state = autoPlayReducer(state, {
      type: "GO_TO_STAGE",
      stageIndex: 5,
      totalStages: 6,
    });
    expect(state.stageIndex).toBe(5);

    // Advancing past final stage transitions to completed
    state = autoPlayReducer(state, { type: "NEXT_STAGE", totalStages: 6 });
    expect(state.status).toBe("completed");
    expect(state.completedStages).toEqual([0, 1, 2, 3, 4, 5]);

    // Resuming from completed replays from stage 0
    const replayed = autoPlayReducer(state, { type: "RESUME" });
    expect(replayed.status).toBe("playing");
    expect(replayed.stageIndex).toBe(0);
    expect(replayed.completedStages).toEqual([]);
  });
});
