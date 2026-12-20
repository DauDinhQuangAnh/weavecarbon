import type { AutoPlayLang, AutoPlayPauseReason, BilingualText } from "./types";

export interface AutoPlayCopySet {
  readonly triggerButton: BilingualText;
  readonly triggerShort: BilingualText;
  readonly playingLabel: BilingualText;
  readonly pausedLabel: BilingualText;
  readonly completedBadge: BilingualText;
  readonly playLabel: BilingualText;
  readonly pauseLabel: BilingualText;
  readonly resumeLabel: BilingualText;
  readonly prevStageLabel: BilingualText;
  readonly nextStageLabel: BilingualText;
  readonly stopLabel: BilingualText;
  readonly replayLabel: BilingualText;
  readonly speedLabel: BilingualText;
  readonly speed1x: string;
  readonly speed15x: string;
  readonly pauseReasonManual: BilingualText;
  readonly pauseReasonUserClick: BilingualText;
  readonly pauseReasonEscape: BilingualText;
  readonly completedTitle: BilingualText;
  readonly completedSubtitle: BilingualText;
  readonly reducedMotionBadge: BilingualText;
  readonly controlBarAriaLabel: BilingualText;
  readonly virtualCursorBadge: BilingualText;
  readonly stagePrefix: BilingualText;
}

export const AUTO_PLAY_COPY: AutoPlayCopySet = {
  triggerButton: {
    vi: "Xem trình diễn tự động",
    en: "Auto-Play Demo",
  },
  triggerShort: {
    vi: "Trình diễn tự động",
    en: "Auto-Play",
  },
  playingLabel: {
    vi: "Đang trình diễn tự động",
    en: "Auto-playing tour",
  },
  pausedLabel: {
    vi: "Đã tạm dừng",
    en: "Paused",
  },
  completedBadge: {
    vi: "Hoàn thành trình diễn",
    en: "Demo Completed",
  },
  playLabel: {
    vi: "Phát",
    en: "Play",
  },
  pauseLabel: {
    vi: "Tạm dừng",
    en: "Pause",
  },
  resumeLabel: {
    vi: "Tiếp tục",
    en: "Resume",
  },
  prevStageLabel: {
    vi: "Bước trước",
    en: "Previous",
  },
  nextStageLabel: {
    vi: "Bước tiếp",
    en: "Next",
  },
  stopLabel: {
    vi: "Dừng",
    en: "Stop",
  },
  replayLabel: {
    vi: "Phát lại",
    en: "Replay",
  },
  speedLabel: {
    vi: "Tốc độ phát",
    en: "Playback speed",
  },
  speed1x: "1x",
  speed15x: "1.5x",
  pauseReasonManual: {
    vi: "Đã tạm dừng trình diễn. Nhấn Tiếp tục để chạy tiếp kịch bản.",
    en: "Tour paused. Click Resume to continue the walkthrough.",
  },
  pauseReasonUserClick: {
    vi: "Đã tạm dừng vì bạn tương tác trực tiếp. Nhấn Tiếp tục khi sẵn sàng.",
    en: "Paused because you clicked on the workspace. Click Resume when ready.",
  },
  pauseReasonEscape: {
    vi: "Đã tạm dừng bằng phím Esc. Nhấn Tiếp tục hoặc Dừng để thoát.",
    en: "Paused via Esc key. Click Resume to continue or Stop to exit.",
  },
  completedTitle: {
    vi: "Đã hoàn thành chu trình carbon B2B khép kín",
    en: "Closed-loop B2B Carbon Walkthrough Complete",
  },
  completedSubtitle: {
    vi: "Bạn đã xem đủ 6 chặng: Tổng quan → Dữ liệu hoạt động AI → Sản phẩm → Nhà cung cấp → Giảm phát thải What-If → Xuất báo cáo PDF/Excel.",
    en: "You have toured all 6 stages: Overview → AI Activity Data → Products → Suppliers → What-If Mitigation → PDF/Excel Report Builder.",
  },
  reducedMotionBadge: {
    vi: "Chế độ giảm chuyển động",
    en: "Reduced motion",
  },
  controlBarAriaLabel: {
    vi: "Thanh điều khiển trình diễn tự động",
    en: "Auto-play demo controls",
  },
  virtualCursorBadge: {
    vi: "WeaveCarbon Demo",
    en: "WeaveCarbon Demo",
  },
  stagePrefix: {
    vi: "Chặng",
    en: "Stage",
  },
};

export function pickAutoPlayText(
  text: BilingualText,
  lang: AutoPlayLang
): string {
  return lang === "en" ? text.en : text.vi;
}

export function formatStageCounter(
  index: number,
  total: number,
  lang: AutoPlayLang
): string {
  const safeTotal = Math.max(1, total);
  const displayIndex = Math.min(Math.max(1, index + 1), safeTotal);
  return lang === "en"
    ? `Stage ${displayIndex}/${safeTotal}`
    : `Chặng ${displayIndex}/${safeTotal}`;
}

export function getPauseReasonMessage(
  reason: AutoPlayPauseReason,
  lang: AutoPlayLang
): string | null {
  if (reason === "manual") {
    return pickAutoPlayText(AUTO_PLAY_COPY.pauseReasonManual, lang);
  }
  if (reason === "user_click") {
    return pickAutoPlayText(AUTO_PLAY_COPY.pauseReasonUserClick, lang);
  }
  if (reason === "escape") {
    return pickAutoPlayText(AUTO_PLAY_COPY.pauseReasonEscape, lang);
  }
  return null;
}
