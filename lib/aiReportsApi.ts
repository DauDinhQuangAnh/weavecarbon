import { api } from "@/lib/apiClient";

/** Báo cáo AI (Đợt 1–4): XLSX số liệu + PDF đánh giá do AI tạo. API: /api/ai-reports */

export type AiReportCode =
  | "BC-01" | "BC-02" | "BC-03" | "BC-04" | "BC-05" | "BC-06" | "BC-07" | "BC-08" | "BC-09" | "BC-10"
  | "BC-11" | "BC-12" | "BC-13" | "BC-14" | "BC-15";
export type AiReportStatus = "queued" | "computing" | "data_ready" | "assessing" | "completed" | "partial" | "failed";
export type AiReportFileKind = "xlsx" | "pdf";

export interface AiReportParamOption {
  value: string;
  label: string;
}

export interface AiReportParam {
  key: string;
  label: string;
  type: "period" | "year" | "text" | "select" | "product" | "date";
  required: boolean;
  help?: string;
  /** Gợi ý mẫu trong ô nhập (vd. mã CN "7208 51 00"). */
  placeholder?: string;
  /** Nhãn của lựa chọn "để trống" trong ô chọn sản phẩm (mỗi báo cáo có ý nghĩa riêng). */
  emptyLabel?: string;
  options?: AiReportParamOption[];
}

export interface AiReportDefinition {
  code: AiReportCode;
  title: string;
  shortTitle?: string;
  purpose: string;
  audience?: string;
  version: string;
  /** Đợt triển khai (1, 2, …). */
  wave?: number;
  params: AiReportParam[];
  questions: Array<{ id: string; text: string }>;
  scopeNotes?: string[];
}

export type AiReportCheckLevel = "pass" | "warning" | "blocker" | "info";

/** Một dòng "Kiểm tra trước khi phát hành" (quy tắc cố định ở máy chủ, không do AI). */
export interface AiReportCheck {
  id: string;
  label: string;
  level: AiReportCheckLevel;
  detail: string;
}

export interface AiReportChecks {
  pass: number;
  warning: number;
  blocker: number;
  info: number;
  items: AiReportCheck[];
}

/** Số liệu đã quét từ snapshot (hiện ở hoạt ảnh tạo báo cáo). */
export interface AiReportScan {
  dataRows: number;
  sheets: number;
  evidencePct: number | null;
}

export interface AiReport {
  id: string;
  code: AiReportCode;
  title: string;
  status: AiReportStatus;
  params: Record<string, unknown>;
  useSample: boolean;
  periodLabel: string | null;
  subjectLabel: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  hasXlsx: boolean;
  hasPdf: boolean;
  aiProvider: string | null;
  aiModel: string | null;
  removedAnswers?: number;
  reviewedBy: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  completedAt: string | null;
  /** Chỉ có ở chi tiết báo cáo (GET /ai-reports/:id); null khi chưa có snapshot. */
  checks?: AiReportChecks | null;
  scan?: AiReportScan | null;
}

export interface CreateAiReportInput {
  code: AiReportCode;
  params: Record<string, unknown>;
  useSample: boolean;
}

const TERMINAL: ReadonlySet<AiReportStatus> = new Set(["completed", "partial", "failed"]);

export const isTerminalAiReportStatus = (status: AiReportStatus) => TERMINAL.has(status);

const asciiSlug = (text: string | null) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Cùng quy tắc đặt tên file với máy chủ, ví dụ BC-01_Thang-11-2026_DEMO.xlsx */
export const aiReportFileName = (
  report: Pick<AiReport, "code" | "periodLabel" | "useSample">,
  kind: AiReportFileKind
) => `${[report.code, asciiSlug(report.periodLabel), report.useSample ? "DEMO" : null].filter(Boolean).join("_")}.${kind}`;

const fresh = { disableResponseCache: true } as const;
const reportPath = (id: string) => `/ai-reports/${encodeURIComponent(id)}`;

export const aiReportsApi = {
  definitions: () => api.get<AiReportDefinition[]>("/ai-reports/definitions", { cacheTtlMs: 300_000 }),
  list: () => api.get<AiReport[]>("/ai-reports", fresh),
  get: (id: string) => api.get<AiReport>(reportPath(id), fresh),
  create: (input: CreateAiReportInput) =>
    api.post<AiReport>("/ai-reports", input),
  reassess: (id: string) => api.post<AiReport>(`${reportPath(id)}/reassess`),
  review: (id: string, name: string) =>
    api.post<AiReport>(`${reportPath(id)}/review`, { name }),
  download: (id: string, kind: AiReportFileKind) =>
    api.get<Blob>(`${reportPath(id)}/files/${kind}`, { responseType: "blob", disableResponseCache: true }),
};
