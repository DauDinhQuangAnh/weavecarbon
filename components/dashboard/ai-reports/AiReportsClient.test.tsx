// @vitest-environment jsdom

import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/apiClient";
import type { AiReport, AiReportDefinition } from "@/lib/aiReportsApi";

vi.mock("next/navigation", () => ({ usePathname: () => "/report-builder" }));

const api = vi.hoisted(() => ({
  definitions: vi.fn(),
  list: vi.fn(),
  get: vi.fn(),
  create: vi.fn(),
  reassess: vi.fn(),
  review: vi.fn(),
  download: vi.fn(),
}));
vi.mock("@/lib/aiReportsApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/aiReportsApi")>()),
  aiReportsApi: api,
}));
vi.mock("@/lib/products/productsQueries", () => ({ fetchProducts: vi.fn().mockResolvedValue({ items: [], pagination: { total: 0 } }) }));

import AiReportsClient from "./AiReportsClient";

const def = (code: AiReportDefinition["code"], title: string, params: AiReportDefinition["params"] = []): AiReportDefinition => ({
  code, title, purpose: `Mục đích ${code}`, version: "1.0.0", params, questions: [{ id: `${code}-Q1`, text: "Câu hỏi?" }],
});
const DEFINITIONS = [
  def("BC-01", "Báo cáo carbon định kỳ", [{ key: "period", label: "Kỳ báo cáo", type: "period", required: true, help: "Tháng (YYYY-MM) hoặc quý." }]),
  def("BC-02", "Kiểm kê khí nhà kính cấp cơ sở (Mẫu 06)", [{ key: "reportingYear", label: "Năm kiểm kê", type: "year", required: true }]),
  def("BC-04", "Dấu chân carbon sản phẩm (PCF)"),
  def("BC-09", "Chất lượng dữ liệu & khoảng trống"),
  { ...def("BC-03", "Kiểm kê khí nhà kính cấp doanh nghiệp"), wave: 2 },
  { ...def("BC-05", "Carbon theo lô hàng"), wave: 2 },
  {
    ...def("BC-10", "Gói bằng chứng (cho buyer / bên xác minh)", [
      { key: "productId", label: "Sản phẩm", type: "product", required: false, emptyLabel: "Gói bằng chứng hoàn tất gần nhất" },
    ]),
    wave: 2,
  },
  {
    ...def("BC-08", "CBAM (chỉ hàng thuộc Phụ lục I)", [
      { key: "cnCode", label: "Mã CN của hàng", type: "text", required: true, placeholder: "7208 51 00" },
      { key: "period", label: "Kỳ", type: "text", required: false, placeholder: "2026 hoặc 2026-Q2" },
    ]),
    wave: 3,
  },
  { ...def("BC-14", "Tuân thủ sản phẩm theo thị trường"), wave: 3 },
  { ...def("BC-11", "Nhà cung cấp & mức độ trọng yếu"), wave: 4 },
  {
    ...def("BC-12", "Rủi ro khí hậu", [
      { key: "scenarioKind", label: "Loại kịch bản", type: "select", required: true, options: [{ value: "historical", label: "Quan trắc (lịch sử)" }, { value: "projection", label: "Dự phóng" }] },
    ]),
    wave: 4,
  },
  { ...def("BC-15", "Vận hành WeaveNode & đo lường"), wave: 4 },
];
const report = (overrides: Partial<AiReport> = {}): AiReport => ({
  id: "r1", code: "BC-01", title: "Báo cáo carbon định kỳ", status: "completed", params: {}, useSample: true,
  periodLabel: "Tháng 11/2026", subjectLabel: "Toàn doanh nghiệp", errorCode: null, errorMessage: null,
  hasXlsx: true, hasPdf: true, aiProvider: "sample", aiModel: "m", reviewedBy: null, createdAt: "2026-12-05T08:00:00Z", completedAt: null,
  ...overrides,
});

describe("AiReportsClient", () => {
  beforeEach(() => {
    Object.values(api).forEach((fn) => fn.mockReset());
    api.definitions.mockResolvedValue(DEFINITIONS);
    api.list.mockResolvedValue([]);
  });
  afterEach(() => cleanup());

  it("shows every report card with its rollout wave", async () => {
    render(<AiReportsClient />);
    for (const d of DEFINITIONS) expect(await screen.findByText(d.title)).toBeDefined();
    expect(screen.getAllByText("Đợt 1").length).toBe(4);
    expect(screen.getAllByText("Đợt 2").length).toBe(3);
    expect(screen.getAllByText("Đợt 3").length).toBe(2);
    expect(screen.getAllByText("Đợt 4").length).toBe(3);
  });

  it("select params start on the report's first option (BC-12 kịch bản quan trắc)", async () => {
    render(<AiReportsClient />);
    fireEvent.click(await screen.findByText("Rủi ro khí hậu"));
    expect(((await screen.findByLabelText(/Loại kịch bản/)) as HTMLSelectElement).value).toBe("historical");
  });

  it("text params show the placeholder the report defines", async () => {
    render(<AiReportsClient />);
    fireEvent.click(await screen.findByText("CBAM (chỉ hàng thuộc Phụ lục I)"));
    expect(((await screen.findByLabelText(/Mã CN của hàng/)) as HTMLInputElement).placeholder).toBe("7208 51 00");
    expect((screen.getByLabelText(/^Kỳ/) as HTMLInputElement).placeholder).toBe("2026 hoặc 2026-Q2");
  });

  it("product picker shows the report's own empty-choice label", async () => {
    render(<AiReportsClient />);
    fireEvent.click(await screen.findByText("Gói bằng chứng (cho buyer / bên xác minh)"));
    const picker = (await screen.findByLabelText("Sản phẩm")) as HTMLSelectElement;
    expect(picker.options[0].textContent).toBe("Gói bằng chứng hoàn tất gần nhất");
  });

  it("shows the Vietnamese blocked message inline", async () => {
    api.create.mockRejectedValue(new ApiError("Tháng 11/2026 chưa có dữ liệu hoạt động.", { status: 422, code: "AI_REPORT_NO_DATA" }));
    render(<AiReportsClient />);
    await screen.findByText("Báo cáo carbon định kỳ");
    expect((screen.getByLabelText("Dùng dữ liệu mẫu") as HTMLInputElement).checked).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Tạo báo cáo" }));
    expect(await screen.findByText("Tháng 11/2026 chưa có dữ liệu hoạt động.")).toBeDefined();
    expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ code: "BC-01", useSample: false }));
  });

  it("sends the selected report's params", async () => {
    api.create.mockResolvedValue(report({ status: "queued" }));
    render(<AiReportsClient />);
    fireEvent.click(await screen.findByText("Kiểm kê khí nhà kính cấp cơ sở (Mẫu 06)"));
    fireEvent.change(screen.getByLabelText("Năm kiểm kê"), { target: { value: "2025" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo báo cáo" }));
    await waitFor(() => expect(api.create).toHaveBeenCalledWith({ code: "BC-02", params: { reportingYear: 2025 }, useSample: false }));
  });

  it("lists history with downloads, reassess for partial and the error message", async () => {
    api.list.mockResolvedValue([
      report(),
      report({ id: "r2", code: "BC-09", title: "Chất lượng dữ liệu & khoảng trống", status: "partial", hasPdf: false, errorMessage: "Chưa tạo được đánh giá AI." }),
    ]);
    api.reassess.mockResolvedValue(report({ id: "r2", status: "assessing" }));
    render(<AiReportsClient />);
    expect(await screen.findByText("Chưa tạo được đánh giá AI.")).toBeDefined();
    expect(screen.getAllByRole("button", { name: /Tải XLSX/ }).length).toBe(2);
    expect(screen.getAllByRole("button", { name: /Tải PDF/ }).length).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Tạo lại đánh giá" }));
    await waitFor(() => expect(api.reassess).toHaveBeenCalledWith("r2"));
  });

  it("marks a report as reviewed with a name", async () => {
    api.list.mockResolvedValue([report()]);
    api.review.mockResolvedValue(report({ reviewedBy: "Trần Thị B" }));
    render(<AiReportsClient />);
    fireEvent.click(await screen.findByRole("button", { name: "Đánh dấu đã xem" }));
    fireEvent.change(screen.getByLabelText("Tên người xem"), { target: { value: "Trần Thị B" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    await waitFor(() => expect(api.review).toHaveBeenCalledWith("r1", "Trần Thị B"));
    expect(await screen.findByText(/Đã xem bởi Trần Thị B/)).toBeDefined();
  });

  it("flags completed reports with guard-removed answers and offers reassess", async () => {
    api.list.mockResolvedValue([
      report({ id: "r1", removedAnswers: 3 }),
      report({ id: "r3", code: "BC-09", title: "Chất lượng dữ liệu & khoảng trống", removedAnswers: 0 }),
    ]);
    api.reassess.mockResolvedValue(report({ id: "r1", status: "assessing" }));
    render(<AiReportsClient />);
    expect(await screen.findByText("Có 3 câu chưa tạo được nhận định tự động")).toBeDefined();
    const buttons = screen.getAllByRole("button", { name: "Tạo lại đánh giá" });
    expect(buttons).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Đánh dấu đã xem" })).toHaveLength(2);
    fireEvent.click(buttons[0]);
    await waitFor(() => expect(api.reassess).toHaveBeenCalledWith("r1"));
  });
});
