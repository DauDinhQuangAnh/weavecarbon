// @vitest-environment jsdom

import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AiReport } from "@/lib/aiReportsApi";

const api = vi.hoisted(() => ({ download: vi.fn() }));
vi.mock("@/lib/aiReportsApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/aiReportsApi")>()),
  aiReportsApi: api,
}));

const files = vi.hoisted(() => ({ saveBlob: vi.fn() }));
vi.mock("@/lib/aiReportPreviewFiles", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/aiReportPreviewFiles")>()),
  saveBlob: files.saveBlob,
}));

const pdfjs = vi.hoisted(() => ({
  GlobalWorkerOptions: { workerSrc: "" },
  getDocument: vi.fn(() => ({
    promise: Promise.resolve({
      numPages: 3,
      getPage: vi.fn(async () => ({
        getViewport: ({ scale }: { scale: number }) => ({ width: 595 * scale, height: 842 * scale }),
        render: vi.fn(() => ({ promise: Promise.resolve() })),
      })),
    }),
    destroy: vi.fn(async () => undefined),
  })),
}));
vi.mock("pdfjs-dist", () => pdfjs);

const sheet = (name: string, rows: string[][]) => ({
  name,
  rowCount: rows.length,
  getRow: (n: number) => ({ cellCount: rows[n - 1]?.length ?? 0, getCell: (c: number) => ({ text: rows[n - 1]?.[c - 1] ?? "" }) }),
});
vi.mock("@/lib/reports/excelRuntime", () => ({
  createWorkbook: async () => ({
    worksheets: [sheet("Tổng quan", [["KIỂM KÊ KHÍ NHÀ KÍNH"], ["Chỉ số", "Giá trị"]]), sheet("KHI", [["Khí", "tCO₂e"], ["CO₂", "1.073,4"]])],
    xlsx: { load: vi.fn(async () => undefined) },
  }),
}));

import AiReportPreviewDialog from "./AiReportPreviewDialog";
import { clearPreviewCache } from "@/lib/aiReportPreviewFiles";

const report = (overrides: Partial<AiReport> = {}): AiReport => ({
  id: "r1", code: "BC-03", title: "Kiểm kê khí nhà kính cấp doanh nghiệp", status: "completed", params: {}, useSample: true,
  periodLabel: "Năm 2025", subjectLabel: "Toàn doanh nghiệp", errorCode: null, errorMessage: null, hasXlsx: true, hasPdf: true,
  aiProvider: "sample", aiModel: "rules", removedAnswers: 0, reviewedBy: null, reviewedAt: null,
  createdAt: "2026-12-09T13:00:00Z", completedAt: "2026-12-09T13:00:05Z",
  checks: { pass: 7, warning: 2, blocker: 0, info: 1, items: [] }, ...overrides,
});

const pdfBlob = new Blob(["%PDF"], { type: "application/pdf" });
const xlsxBlob = new Blob(["xlsx"], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });

describe("AiReportPreviewDialog", () => {
  beforeEach(() => {
    clearPreviewCache();
    api.download.mockImplementation(async (_id: string, kind: string) => (kind === "pdf" ? pdfBlob : xlsxBlob));
  });
  afterEach(() => { cleanup(); vi.clearAllMocks(); });

  it("mở ở tab PDF, hiện số trang và 4 ô kiểm tra trước phát hành", async () => {
    render(<AiReportPreviewDialog open report={report()} onOpenChange={() => {}} />);
    await screen.findByText("Trang 1/3");
    expect(pdfjs.GlobalWorkerOptions.workerSrc).toBe("/vendor/pdfjs/pdf.worker.min.mjs");
    const tiles = screen.getByLabelText("Kiểm tra trước khi phát hành").textContent;
    expect(tiles).toContain("7PASS");
    expect(tiles).toContain("2WARNING");
    expect(tiles).toContain("0BLOCKER");
    expect(tiles).toContain("1INFO");
  });

  it("tab Excel: liệt kê sheet, đổi sheet thì đổi bảng", async () => {
    render(<AiReportPreviewDialog open report={report()} onOpenChange={() => {}} />);
    // Radix Tabs kích hoạt bằng mousedown (nút trái), không phải click.
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Excel" }), { button: 0, ctrlKey: false });
    await screen.findByRole("button", { name: "Tổng quan" });
    expect(screen.getByText("KIỂM KÊ KHÍ NHÀ KÍNH")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "KHI" }));
    await screen.findByText("1.073,4");
    expect(screen.queryByText("KIỂM KÊ KHÍ NHÀ KÍNH")).toBeNull();
  });

  it("nút tải dùng đúng tệp đang xem; mỗi loại chỉ tải từ máy chủ một lần", async () => {
    render(<AiReportPreviewDialog open report={report()} onOpenChange={() => {}} />);
    await screen.findByText("Trang 1/3");
    fireEvent.click(screen.getByRole("button", { name: "Tải PDF" }));
    await waitFor(() => expect(files.saveBlob).toHaveBeenCalledWith(pdfBlob, expect.stringMatching(/^BC-03.*\.pdf$/)));
    fireEvent.click(screen.getByRole("button", { name: "Tải Excel" }));
    await waitFor(() => expect(files.saveBlob).toHaveBeenCalledWith(xlsxBlob, expect.stringMatching(/^BC-03.*\.xlsx$/)));
    expect(api.download.mock.calls.filter(([, kind]) => kind === "pdf")).toHaveLength(1);
    expect(api.download.mock.calls.filter(([, kind]) => kind === "xlsx")).toHaveLength(1);
  });

  it("báo cáo chưa có PDF (partial): mở thẳng tab Excel, tab PDF bị khoá", async () => {
    render(<AiReportPreviewDialog open report={report({ status: "partial", hasPdf: false })} onOpenChange={() => {}} />);
    await screen.findByRole("button", { name: "Tổng quan" });
    expect(screen.getByRole("tab", { name: "PDF" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "Tải PDF" }).hasAttribute("disabled")).toBe(true);
  });

  it("tải lỗi: hiện thông báo và Thử lại", async () => {
    api.download.mockRejectedValueOnce(new Error("Mất kết nối"));
    render(<AiReportPreviewDialog open report={report()} onOpenChange={() => {}} />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Mất kết nối");
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    await screen.findByText("Trang 1/3");
  });
});
