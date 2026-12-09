import { describe, expect, it } from "vitest";
import { SCAN_STEPS, INITIAL_SCAN, nextVisibleStep, scanTarget, type ScanProgress } from "./aiReportScan";

const run = (from: ScanProgress, target: ScanProgress, ticks: number, ms = 300) => {
  let p = from;
  for (let i = 0; i < ticks; i += 1) p = nextVisibleStep(p, target, ms);
  return p;
};

describe("bước quét báo cáo AI bám trạng thái thật của máy chủ", () => {
  it("có 6 bước theo thứ tự", () => {
    expect(SCAN_STEPS.map((s) => s.id)).toEqual(["scope", "collect", "reconcile", "factors", "ai", "guard"]);
    expect(SCAN_STEPS.every((s) => s.label && s.hint)).toBe(true);
  });

  it("ánh xạ trạng thái → đích (running là chỉ số 0-based)", () => {
    expect(scanTarget("submitting")).toEqual({ done: 0, running: 0, failedAt: null });
    expect(scanTarget("queued")).toEqual({ done: 0, running: 0, failedAt: null });
    expect(scanTarget("computing")).toEqual({ done: 1, running: 1, failedAt: null });
    expect(scanTarget("data_ready")).toEqual({ done: 4, running: 4, failedAt: null });
    expect(scanTarget("assessing")).toEqual({ done: 4, running: 4, failedAt: null });
    expect(scanTarget("completed")).toEqual({ done: 6, running: null, failedAt: null });
    expect(scanTarget("partial")).toEqual({ done: 4, running: null, failedAt: 4 });
  });

  it("failed: dừng ngay tại bước đang hiện (vd. bước 2 khi lỗi ở pha tính số liệu)", () => {
    const visible = { done: 1, running: 1, failedAt: null };
    expect(scanTarget("failed", visible)).toEqual({ done: 1, running: null, failedAt: 1 });
    expect(nextVisibleStep(visible, scanTarget("failed", visible), 0)).toEqual({ done: 1, running: null, failedAt: 1 });
  });

  it("tiến tối đa 1 bước mỗi 300 ms và không bao giờ vượt trạng thái thật", () => {
    const target = scanTarget("completed");
    expect(nextVisibleStep(INITIAL_SCAN, target, 299)).toEqual(INITIAL_SCAN);
    expect(nextVisibleStep(INITIAL_SCAN, target, 300)).toEqual({ done: 1, running: 1, failedAt: null });
    expect(run(INITIAL_SCAN, target, 6)).toEqual({ done: 6, running: null, failedAt: null });
    const assessing = scanTarget("assessing");
    expect(run(INITIAL_SCAN, assessing, 20)).toEqual({ done: 4, running: 4, failedAt: null });
  });

  it("partial: chạy tới bước AI rồi đánh dấu lỗi ở bước đó", () => {
    expect(run(INITIAL_SCAN, scanTarget("partial"), 10)).toEqual({ done: 4, running: null, failedAt: 4 });
  });
});
