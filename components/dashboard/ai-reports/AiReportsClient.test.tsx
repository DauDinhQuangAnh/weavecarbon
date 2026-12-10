// @vitest-environment jsdom

import React from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/apiClient";
import { translateToEnglish } from "@/lib/i18n/autoTranslate";
import type { AiReport, AiReportDefinition } from "@/lib/aiReportsApi";
import { SCAN_STEPS } from "@/lib/aiReportScan";

vi.mock("next/navigation", () => ({ usePathname: () => "/report-builder" }));

const api = vi.hoisted(() => ({
  definitions: vi.fn(),
  list: vi.fn(),
  get: vi.fn(),
  preview: vi.fn(),
  compare: vi.fn(),
  create: vi.fn(),
  reassess: vi.fn(),
  review: vi.fn(),
  download: vi.fn(),
}));
const schedulesApi = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  runDue: vi.fn(),
}));
const sharesApi = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  revoke: vi.fn(),
}));
vi.mock("@/lib/aiReportsApi", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/aiReportsApi")>()),
  aiReportsApi: api,
  aiReportSchedulesApi: schedulesApi,
  aiReportSharesApi: sharesApi,
}));
vi.mock("pdfjs-dist", () => ({
  GlobalWorkerOptions: { workerSrc: "" },
  getDocument: () => ({
    promise: Promise.resolve({ numPages: 2, getPage: async () => ({ getViewport: () => ({ width: 595, height: 842 }), render: () => ({ promise: Promise.resolve() }) }) }),
    destroy: async () => undefined,
  }),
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
    Object.values(schedulesApi).forEach((fn) => fn.mockReset());
    Object.values(sharesApi).forEach((fn) => fn.mockReset());
    api.definitions.mockResolvedValue(DEFINITIONS);
    api.list.mockResolvedValue([]);
    schedulesApi.list.mockResolvedValue([]);
    sharesApi.list.mockResolvedValue([]);
  });
  afterEach(() => cleanup());

  it("shows every report card with its business group instead of a rollout wave", async () => {
    render(<AiReportsClient />);
    await screen.findByText("Vận hành WeaveNode & đo lường");
    expect(screen.queryByText(/^Đợt \d$/)).toBeNull();
    expect(screen.getAllByText("Định kỳ").length).toBe(1);
    expect(screen.getAllByText("Kiểm kê KNK").length).toBe(2);
    expect(screen.getAllByText("Sản phẩm & lô hàng").length).toBe(2);
    expect(screen.getAllByText("Thị trường & CBAM").length).toBe(2);
    expect(screen.getAllByText("Chuỗi cung ứng").length).toBe(2);
    expect(screen.getAllByText("Đo lường & dữ liệu").length).toBe(3);
  });

  it("group labels have English translations", () => {
    for (const vi of ["Định kỳ", "Kiểm kê KNK", "Sản phẩm & lô hàng", "Thị trường & CBAM", "Chuỗi cung ứng", "Đo lường & dữ liệu", "Báo cáo khác"]) {
      expect(translateToEnglish(vi), vi).not.toBe(vi);
    }
    expect(translateToEnglish("Thị trường & CBAM")).toBe("Markets & CBAM");
  });

  it("generated reports render as stacked cards on mobile with status, downloads and actions labelled", async () => {
    api.list.mockResolvedValue([report(), report({ id: "r2", code: "BC-09", title: "Chất lượng dữ liệu & khoảng trống" })]);
    render(<AiReportsClient />);
    const table = (await screen.findAllByRole("button", { name: /Tải XLSX/ }))[0].closest("table") as HTMLTableElement;
    // Không cuộn ngang trên mobile: bề rộng tối thiểu 760px chỉ áp dụng từ md trở lên.
    expect(table.className).not.toMatch(/(^|\s)min-w-\[760px\]/);
    expect(table.className).toMatch(/md:min-w-\[760px\]/);
    expect(table.className).toMatch(/(^|\s)block(\s|$)/);
    expect(table.parentElement?.className).not.toMatch(/(^|\s)overflow-x-auto/);
    const rows = table.querySelectorAll("tbody tr");
    expect(rows.length).toBe(2);
    rows.forEach((row) => {
      expect(row.className).toMatch(/(^|\s)block(\s|$)/);
      expect(row.className).toMatch(/md:table-row/);
      expect(within(row as HTMLElement).getByText("Trạng thái")).toBeDefined();
      expect(within(row as HTMLElement).getByText("Tải về")).toBeDefined();
      expect(within(row as HTMLElement).getByText("Thao tác")).toBeDefined();
    });
    expect(table.querySelector("thead")?.className).toMatch(/hidden md:table-header-group/);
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
    await screen.findAllByText("Báo cáo carbon định kỳ");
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

  it("bấm Tạo báo cáo: mở hộp thoại quét 6 bước, xong thì tự mở xem trước kèm kiểm tra phát hành", async () => {
    const created = report({ id: "new-1", status: "completed", createdAt: "2026-12-09T13:00:00Z" });
    api.create.mockResolvedValue(created);
    api.get.mockResolvedValue({ ...created, scan: { dataRows: 34, sheets: 5, evidencePct: 90 }, checks: { pass: 6, warning: 3, blocker: 0, info: 1, items: [] } });
    api.download.mockResolvedValue(new Blob(["%PDF"], { type: "application/pdf" }));
    render(<AiReportsClient />);
    await screen.findByText("Báo cáo carbon định kỳ");
    fireEvent.click(screen.getByRole("button", { name: "Tạo báo cáo" }));
    const list = await screen.findByRole("list", { name: "Các bước quét dữ liệu" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(6);
    expect(await screen.findByRole("heading", { name: "Xem trước báo cáo" }, { timeout: 5000 })).toBeDefined();
    expect(api.get).toHaveBeenCalledWith("new-1");
    expect(screen.getByLabelText("Kiểm tra trước khi phát hành").textContent).toContain("6PASS");
  });

  it("mỗi báo cáo đã có tệp có nút Xem trước mở màn xem trước", async () => {
    api.list.mockResolvedValue([report(), report({ id: "r2", status: "assessing", hasPdf: false, hasXlsx: false })]);
    api.get.mockResolvedValue(report());
    api.download.mockResolvedValue(new Blob(["%PDF"], { type: "application/pdf" }));
    render(<AiReportsClient />);
    const buttons = await screen.findAllByRole("button", { name: "Xem trước" });
    expect(buttons).toHaveLength(1);
    fireEvent.click(buttons[0]);
    expect(await screen.findByRole("heading", { name: "Xem trước báo cáo" })).toBeDefined();
    await waitFor(() => expect(api.download).toHaveBeenCalledWith("r1", "pdf"));
  });

  it("chữ mới của hộp thoại quét và xem trước đều có bản tiếng Anh", () => {
    const VI = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
    const texts = [
      "Đang tạo báo cáo", "Đã tạo xong báo cáo", "Chưa tạo được báo cáo", "Đang gửi yêu cầu…", "Chạy nền, đóng cửa sổ",
      "Xem trước báo cáo", "Xem trước", "Tải Excel", "Đang dựng trang PDF…", "Đang đọc tệp Excel…", "Đang tải tệp…",
      "Trang 2/9", "34 dòng dữ liệu trong 5 bảng", "6 đạt · 3 cần rà soát · 0 chặn", "Đang hiện 200/350 dòng; tệp tải về có đủ.",
      "Báo cáo này chưa có tệp PDF.", "Không đọc được tệp PDF để xem trước. Bạn vẫn tải được tệp.",
      "Không đọc được tệp Excel để xem trước. Bạn vẫn tải được tệp.", "Không tải được tệp để xem trước.",
      ...SCAN_STEPS.flatMap((step) => [step.label, step.hint]),
    ];
    for (const vi of texts) expect(translateToEnglish(vi), vi).not.toMatch(VI);
  });

  it("supports EN output language selection, inline preview drawer and period comparison", async () => {
    api.create.mockResolvedValue(report({ id: "r-en", locale: "en", status: "queued" }));
    api.list.mockResolvedValue([
      report({ id: "r1", code: "BC-01", periodLabel: "Tháng 11/2026", locale: "en" }),
      report({ id: "r2", code: "BC-01", periodLabel: "Tháng 10/2026", locale: "vi" }),
    ]);
    api.preview.mockResolvedValue({
      id: "r1", code: "BC-01", locale: "en", title: "Periodic Carbon Report", status: "completed",
      useSample: true, periodLabel: "Month 11/2026", subjectLabel: "Entire company", companyName: "Acme",
      hasPdf: true, hasXlsx: true, aiProvider: "sample", aiModel: "m", removedAnswers: 0,
      reviewedBy: null, reviewedAt: null, createdAt: "2026-12-05T08:00:00Z", completedAt: null,
      kpis: [{ id: "KPI-01", label: "Total Scope 1 + 2", value: 120.5, unit: "tCO₂e", status: "ok" }],
      summary: [{ statement: "Total emissions reached 120.5 tCO₂e.", status: "ok", refs: ["KPI-01"], actionUrl: "/emissions" }],
      answers: [],
      recommendations: [],
      quality: { l3PlusPct: 80, evidencePct: 75, verifiedPct: 70, assessedItems: 4, avgScore: 3.5, levels: {}, gaps: [{ ref: "GAP-1", group: "Fuel invoices", status: "Open", risk: "High", action: "Upload bills", deadline: null, actionUrl: "/activity-data" }] },
      sheets: [],
    });
    api.compare.mockResolvedValue({
      code: "BC-01",
      base: { id: "r2", periodLabel: "Tháng 10/2026", subjectLabel: null, locale: "vi", createdAt: "2026-11-05T08:00:00Z" },
      target: { id: "r1", periodLabel: "Tháng 11/2026", subjectLabel: null, locale: "en", createdAt: "2026-12-05T08:00:00Z" },
      kpiDiffs: [{ id: "KPI-01", label: "Total Scope 1 + 2", unit: "tCO₂e", baseValue: 130, targetValue: 120.5, delta: -9.5, deltaPct: -7.3, baseStatus: "watch", targetStatus: "ok" }],
      qualityDiff: { l3PlusPct: { base: 70, target: 80, delta: 10 }, evidencePct: { base: 70, target: 75, delta: 5 }, verifiedPct: { base: 60, target: 70, delta: 10 }, gapCount: { base: 2, target: 1, delta: -1 } },
      gapsResolved: [{ group: "Old gap", risk: "High" }],
      gapsAdded: [],
    });

    render(<AiReportsClient />);
    await screen.findAllByText("Báo cáo carbon định kỳ");

    // Select EN locale and create
    fireEvent.change(screen.getByLabelText("Ngôn ngữ xuất báo cáo"), { target: { value: "en" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo báo cáo" }));
    await waitFor(() => expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ code: "BC-01", locale: "en" })));
    // Tạo báo cáo mở hộp thoại quét (modal); chạy nền rồi đóng để thao tác tiếp trên trang.
    fireEvent.click(await screen.findByRole("button", { name: "Chạy nền, đóng cửa sổ" }));

    // Open preview drawer
    const previewBtns = screen.getAllByRole("button", { name: /Xem nhanh/ });
    fireEvent.click(previewBtns[0]);
    expect(await screen.findByText("Total Scope 1 + 2")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "Đóng xem nhanh" }));

    // Open comparison modal
    fireEvent.click(screen.getByRole("button", { name: /So sánh 2 kỳ/ }));
    fireEvent.click(screen.getByRole("button", { name: /So sánh ngay/ }));
    expect(await screen.findByText(/Old gap/)).toBeDefined();
  });
});

