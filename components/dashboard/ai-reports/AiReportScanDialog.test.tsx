// @vitest-environment jsdom

import React from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AiReport } from "@/lib/aiReportsApi";
import AiReportScanDialog from "./AiReportScanDialog";

const report = (overrides: Partial<AiReport> = {}): AiReport => ({
  id: "r1", code: "BC-03", title: "Kiểm kê khí nhà kính cấp doanh nghiệp", status: "assessing", params: {}, useSample: true,
  periodLabel: "Năm 2025", subjectLabel: "Toàn doanh nghiệp", errorCode: null, errorMessage: null, hasXlsx: true, hasPdf: false,
  aiProvider: null, aiModel: null, removedAnswers: 0, reviewedBy: null, reviewedAt: null,
  createdAt: "2026-12-09T13:00:00Z", completedAt: null, ...overrides,
});

const done = {
  status: "completed" as const, hasPdf: true,
  scan: { dataRows: 53, sheets: 7, evidencePct: 90 },
  checks: { pass: 7, warning: 2, blocker: 0, info: 1, items: [] },
};

const mockMatchMedia = (reduce: boolean) => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: reduce && query.includes("reduce"), media: query, onchange: null,
    addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
};

const steps = () => within(screen.getByRole("list", { name: "Các bước quét dữ liệu" })).getAllByRole("listitem");
// Tua từng đoạn 50 ms: mỗi bước mới được hẹn giờ sau khi React vẽ lại bước trước.
const advance = async (ms: number) => {
  for (let t = 0; t < ms; t += 50) await act(async () => { vi.advanceTimersByTime(50); });
};

describe("AiReportScanDialog", () => {
  beforeEach(() => { vi.useFakeTimers(); mockMatchMedia(false); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("đang assessing: 4 bước xong, bước AI đang chạy, chưa có nút xem trước", async () => {
    const onPreview = vi.fn();
    render(<AiReportScanDialog open report={report()} onOpenChange={() => {}} onRetry={() => {}} onPreview={onPreview} />);
    await advance(3000);
    const items = steps();
    expect(items).toHaveLength(6);
    expect(items.slice(0, 4).every((li) => li.getAttribute("data-state") === "done")).toBe(true);
    expect(items[4].getAttribute("data-state")).toBe("running");
    expect(items[4].getAttribute("aria-busy")).toBe("true");
    expect(items[5].getAttribute("data-state")).toBe("pending");
    expect(screen.queryByRole("button", { name: "Xem trước báo cáo" })).toBeNull();
    expect(onPreview).not.toHaveBeenCalled();
  });

  it("hoàn tất: đủ 6 bước, hiện số liệu thật đã quét và số kiểm tra, mở xem trước đúng một lần", async () => {
    const onPreview = vi.fn();
    const { rerender } = render(<AiReportScanDialog open report={report()} onOpenChange={() => {}} onRetry={() => {}} onPreview={onPreview} />);
    await advance(3000);
    rerender(<AiReportScanDialog open report={report(done)} onOpenChange={() => {}} onRetry={() => {}} onPreview={onPreview} />);
    await advance(3000);
    const items = steps();
    expect(items.every((li) => li.getAttribute("data-state") === "done")).toBe(true);
    expect(items[1].textContent).toContain("53 dòng dữ liệu trong 7 bảng");
    expect(items[5].textContent).toContain("7 đạt · 2 cần rà soát · 0 chặn");
    expect(screen.getByRole("button", { name: "Xem trước báo cáo" })).toBeDefined();
    expect(onPreview).toHaveBeenCalledTimes(1);
  });

  it("lỗi ở pha tính số liệu: bước 2 hiện lỗi, nêu thông báo của máy chủ và nút Thử lại", async () => {
    const onRetry = vi.fn();
    const onPreview = vi.fn();
    const { rerender } = render(<AiReportScanDialog open report={report({ status: "computing" })} onOpenChange={() => {}} onRetry={onRetry} onPreview={onPreview} />);
    await advance(2000);
    rerender(<AiReportScanDialog open report={report({ status: "failed", errorMessage: "Kỳ này chưa có dữ liệu hoạt động." })} onOpenChange={() => {}} onRetry={onRetry} onPreview={onPreview} />);
    await advance(50);
    const items = steps();
    expect(items[1].getAttribute("data-state")).toBe("failed");
    expect(screen.getByRole("alert").textContent).toContain("Kỳ này chưa có dữ liệu hoạt động.");
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onPreview).not.toHaveBeenCalled();
  });

  it("giảm chuyển động: không có vòng xoay", async () => {
    mockMatchMedia(true);
    render(<AiReportScanDialog open report={report()} onOpenChange={() => {}} onRetry={() => {}} onPreview={() => {}} />);
    await advance(3000);
    expect(document.querySelector(".animate-spin")).toBeNull();
    expect(steps()[4].getAttribute("data-state")).toBe("running");
  });
});
