import type { AiReportStatus } from "@/lib/aiReportsApi";

/**
 * Sáu bước "quét dữ liệu" hiển thị khi tạo báo cáo AI. Tiến độ bám đúng pha thật của máy chủ
 * (queued → computing → data_ready → assessing → completed/partial/failed): hoạt ảnh không bao giờ
 * báo xong một bước khi máy chủ chưa làm xong bước đó.
 */
export const SCAN_STEPS = [
  { id: "scope", label: "Xác định đối tượng & kỳ báo cáo", hint: "Doanh nghiệp · cơ sở · sản phẩm · kỳ báo cáo" },
  { id: "collect", label: "Thu thập dữ liệu trong phạm vi", hint: "Hoạt động · chứng từ · hệ số · sản phẩm" },
  { id: "reconcile", label: "Đối chiếu độ đầy đủ, chứng từ & khoảng trống", hint: "Thiếu · ước tính · đối chiếu · độ phủ chứng từ" },
  { id: "factors", label: "Khóa hệ số, GWP & phương pháp", hint: "Hệ số phát thải · GWP · quy tắc phân bổ" },
  { id: "ai", label: "AI viết nhận định", hint: "Trả lời câu hỏi cố định, kèm mã dẫn chứng" },
  { id: "guard", label: "Guard kiểm tra & dựng PDF/Excel", hint: "Loại câu vi phạm quy tắc · kiểm tra trước phát hành" },
] as const;

export type ScanStepId = (typeof SCAN_STEPS)[number]["id"];

/** done: số bước đã xong; running: chỉ số bước đang chạy (0-based); failedAt: bước bị lỗi. */
export interface ScanProgress {
  done: number;
  running: number | null;
  failedAt: number | null;
}

export const INITIAL_SCAN: ScanProgress = { done: 0, running: 0, failedAt: null };
export const SCAN_MIN_STEP_MS = 300;

export function scanTarget(status: AiReportStatus | "submitting", visible: ScanProgress = INITIAL_SCAN): ScanProgress {
  switch (status) {
    case "submitting":
    case "queued":
      return { done: 0, running: 0, failedAt: null };
    case "computing":
      return { done: 1, running: 1, failedAt: null };
    case "data_ready":
    case "assessing":
      return { done: 4, running: 4, failedAt: null };
    case "completed":
      return { done: SCAN_STEPS.length, running: null, failedAt: null };
    case "partial":
      // AI chưa trả lời được hoặc Guard loại phần lớn câu trả lời: có Excel, chưa có PDF.
      return { done: 4, running: null, failedAt: 4 };
    case "failed": {
      const at = Math.min(Math.max(visible.running ?? visible.done, 0), SCAN_STEPS.length - 1);
      return { done: Math.min(visible.done, at), running: null, failedAt: at };
    }
    default:
      return visible;
  }
}

/**
 * Bước hiển thị kế tiếp: tiến tối đa một bước mỗi `minStepMs` cho mắt theo kịp, dừng đúng tại đích.
 * Lỗi máy chủ (failed) hiện ngay, không chờ.
 */
export function nextVisibleStep(prev: ScanProgress, target: ScanProgress, elapsedMs: number, minStepMs = SCAN_MIN_STEP_MS): ScanProgress {
  if (target.failedAt !== null && target.done <= prev.done) {
    return { done: target.done, running: null, failedAt: target.failedAt };
  }
  if (prev.done >= target.done) {
    return prev.done === target.done && prev.running === target.running && prev.failedAt === target.failedAt
      ? prev
      : { done: target.done, running: target.running, failedAt: target.failedAt };
  }
  if (elapsedMs < minStepMs) return prev;
  const done = prev.done + 1;
  if (done === target.done) return { done, running: target.running, failedAt: target.failedAt };
  return { done, running: done, failedAt: null };
}
