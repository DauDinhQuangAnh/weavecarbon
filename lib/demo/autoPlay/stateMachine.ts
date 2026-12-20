import type {
  AutoPlayReducerAction,
  AutoPlaySpeed,
  AutoPlayState,
} from "./types";

export function createInitialAutoPlayState(
  speed: AutoPlaySpeed = 1
): AutoPlayState {
  return {
    status: "idle",
    pauseReason: null,
    speed,
    stageIndex: 0,
    actionIndex: 0,
    activeLabel: null,
    activeCaption: null,
    completedStages: [],
  };
}

export function toggleSpeed(speed: AutoPlaySpeed): AutoPlaySpeed {
  return speed === 1 ? 1.5 : 1;
}

export function scaleDurationMs(
  baseMs: number,
  speed: AutoPlaySpeed,
  reducedMotion: boolean
): number {
  if (!Number.isFinite(baseMs) || baseMs <= 0) return 0;
  const speedFactor = speed === 1.5 ? 1.5 : 1;
  const scaled = Math.round(baseMs / speedFactor);
  if (!reducedMotion) return scaled;
  return Math.max(80, Math.round(scaled * 0.45));
}

function addCompletedStage(
  completedStages: readonly number[],
  stageIndex: number
): readonly number[] {
  if (stageIndex < 0 || completedStages.includes(stageIndex)) {
    return completedStages;
  }
  return [...completedStages, stageIndex].sort((a, b) => a - b);
}

function clampStageIndex(stageIndex: number, totalStages: number): number {
  if (totalStages <= 0) return 0;
  return Math.min(Math.max(0, Math.trunc(stageIndex)), totalStages - 1);
}

export function autoPlayReducer(
  state: AutoPlayState,
  action: AutoPlayReducerAction
): AutoPlayState {
  switch (action.type) {
    case "PLAY": {
      const targetStage =
        typeof action.stageIndex === "number"
          ? Math.max(0, Math.trunc(action.stageIndex))
          : 0;
      return {
        ...state,
        status: "playing",
        pauseReason: null,
        stageIndex: targetStage,
        actionIndex: 0,
        activeLabel: null,
        activeCaption: null,
        completedStages:
          typeof action.stageIndex === "number" ? state.completedStages : [],
      };
    }

    case "PAUSE": {
      if (state.status !== "playing") {
        return state;
      }
      return {
        ...state,
        status: "paused",
        pauseReason: action.reason,
      };
    }

    case "RESUME": {
      if (state.status === "completed") {
        return {
          ...state,
          status: "playing",
          pauseReason: null,
          stageIndex: 0,
          actionIndex: 0,
          activeLabel: null,
          activeCaption: null,
          completedStages: [],
        };
      }
      if (state.status === "paused" || state.status === "idle") {
        return {
          ...state,
          status: "playing",
          pauseReason: null,
        };
      }
      return state;
    }

    case "STOP": {
      return createInitialAutoPlayState(state.speed);
    }

    case "NEXT_STAGE": {
      const total = Math.max(1, action.totalStages);
      const completed = addCompletedStage(state.completedStages, state.stageIndex);
      if (state.stageIndex + 1 >= total) {
        return {
          ...state,
          status: "completed",
          pauseReason: null,
          stageIndex: total - 1,
          actionIndex: 0,
          activeLabel: null,
          activeCaption: null,
          completedStages: Array.from({ length: total }, (_, idx) => idx),
        };
      }
      return {
        ...state,
        status: "playing",
        pauseReason: null,
        stageIndex: state.stageIndex + 1,
        actionIndex: 0,
        activeLabel: null,
        activeCaption: null,
        completedStages: completed,
      };
    }

    case "PREV_STAGE": {
      const prevIndex = Math.max(0, state.stageIndex - 1);
      return {
        ...state,
        status: "playing",
        pauseReason: null,
        stageIndex: prevIndex,
        actionIndex: 0,
        activeLabel: null,
        activeCaption: null,
      };
    }

    case "GO_TO_STAGE": {
      const clamped = clampStageIndex(action.stageIndex, action.totalStages);
      return {
        ...state,
        status: "playing",
        pauseReason: null,
        stageIndex: clamped,
        actionIndex: 0,
        activeLabel: null,
        activeCaption: null,
      };
    }

    case "SET_ACTION": {
      return {
        ...state,
        actionIndex: Math.max(0, Math.trunc(action.actionIndex)),
        activeLabel: action.label ?? null,
        activeCaption: action.caption,
      };
    }

    case "MARK_STAGE_COMPLETED": {
      return {
        ...state,
        completedStages: addCompletedStage(
          state.completedStages,
          action.stageIndex
        ),
      };
    }

    case "COMPLETE": {
      const total = Math.max(1, action.totalStages);
      return {
        ...state,
        status: "completed",
        pauseReason: null,
        stageIndex: total - 1,
        completedStages: Array.from({ length: total }, (_, idx) => idx),
      };
    }

    case "SET_SPEED": {
      return {
        ...state,
        speed: action.speed,
      };
    }
  }
}
