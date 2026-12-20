export type AutoPlayStatus = "idle" | "playing" | "paused" | "completed";

export type AutoPlayPauseReason = "manual" | "user_click" | "escape" | null;

export type AutoPlaySpeed = 1 | 1.5;

export type AutoPlayLang = "vi" | "en";

export type AutoPlayStageId =
  | "overview"
  | "activity-data"
  | "products"
  | "suppliers"
  | "mitigation-operations"
  | "report-builder";

export interface BilingualText {
  readonly vi: string;
  readonly en: string;
}

export type AutoPlayActionType =
  | "spotlight"
  | "click"
  | "drag-slider"
  | "wait-for-target"
  | "wait";

export interface AutoPlayAction {
  readonly id: string;
  readonly type: AutoPlayActionType;
  readonly selectors?: readonly string[];
  readonly label?: BilingualText;
  readonly caption: BilingualText;
  readonly durationMs: number;
  readonly sliderFrom?: number;
  readonly sliderTo?: number;
  readonly waitTimeoutMs?: number;
  readonly optional?: boolean;
}

export interface AutoPlayStage {
  readonly id: AutoPlayStageId;
  readonly index: number;
  readonly route: string;
  readonly title: BilingualText;
  readonly summary: BilingualText;
  readonly actions: readonly AutoPlayAction[];
}

export interface CursorPoint {
  x: number;
  y: number;
}

export interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  borderRadius: number;
}

export interface AutoPlayState {
  status: AutoPlayStatus;
  pauseReason: AutoPlayPauseReason;
  speed: AutoPlaySpeed;
  stageIndex: number;
  actionIndex: number;
  activeLabel: BilingualText | null;
  activeCaption: BilingualText | null;
  completedStages: readonly number[];
}

export type AutoPlayReducerAction =
  | { type: "PLAY"; stageIndex?: number }
  | { type: "PAUSE"; reason: Exclude<AutoPlayPauseReason, null> }
  | { type: "RESUME" }
  | { type: "STOP" }
  | { type: "NEXT_STAGE"; totalStages: number }
  | { type: "PREV_STAGE" }
  | { type: "GO_TO_STAGE"; stageIndex: number; totalStages: number }
  | {
      type: "SET_ACTION";
      actionIndex: number;
      label?: BilingualText | null;
      caption: BilingualText | null;
    }
  | { type: "MARK_STAGE_COMPLETED"; stageIndex: number }
  | { type: "COMPLETE"; totalStages: number }
  | { type: "SET_SPEED"; speed: AutoPlaySpeed };
