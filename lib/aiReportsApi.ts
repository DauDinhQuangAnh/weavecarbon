import { api } from "@/lib/apiClient";

/** Báo cáo AI (Đợt 1–4): XLSX số liệu + PDF đánh giá do AI tạo. API: /api/ai-reports */

export type AiReportCode =
  | "BC-01" | "BC-02" | "BC-03" | "BC-04" | "BC-05" | "BC-06" | "BC-07" | "BC-08" | "BC-09" | "BC-10"
  | "BC-11" | "BC-12" | "BC-13" | "BC-14" | "BC-15";
export type AiReportStatus = "queued" | "computing" | "data_ready" | "assessing" | "completed" | "partial" | "failed";
export type AiReportFileKind = "xlsx" | "pdf";
export type AiReportLocale = "vi" | "en";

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

export interface AiReport {
  id: string;
  code: AiReportCode;
  title: string;
  status: AiReportStatus;
  locale?: AiReportLocale;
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
}

export interface CreateAiReportInput {
  code: AiReportCode;
  params: Record<string, unknown>;
  useSample: boolean;
  locale?: AiReportLocale;
}

export interface AiReportPreviewKpi {
  id: string;
  label: string;
  value: number | null;
  unit?: string;
  previous?: number | null;
  changePct?: number | null;
  status: "ok" | "watch" | "risk" | "missing";
}

export interface AiReportPreviewGap {
  ref: string;
  group: string;
  status: string;
  risk: string;
  action: string;
  deadline: string | null;
  actionUrl: string;
}

export interface AiReportPreview {
  id: string;
  code: AiReportCode;
  locale: AiReportLocale;
  title: string;
  status: AiReportStatus;
  useSample: boolean;
  periodLabel: string | null;
  subjectLabel: string | null;
  companyName: string | null;
  hasPdf: boolean;
  hasXlsx: boolean;
  aiProvider: string | null;
  aiModel: string | null;
  removedAnswers: number;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  completedAt: string | null;
  kpis: AiReportPreviewKpi[];
  summary: Array<{ statement: string; status: string; refs: string[]; actionUrl: string }>;
  answers: Array<{
    questionId: string;
    question: string;
    conclusion: string;
    status: string;
    confidence: string;
    actions: string[];
    evidence: Array<{ text: string; ref: string | null; actionUrl: string }>;
  }>;
  recommendations: Array<{
    title: string;
    why: string;
    impact: string;
    effort: string;
    horizon: string;
    refs: string[];
    actionUrl: string;
  }>;
  quality: {
    l3PlusPct: number | null;
    evidencePct: number | null;
    verifiedPct: number | null;
    assessedItems: number;
    avgScore: number | null;
    levels: Record<string, number>;
    gaps: AiReportPreviewGap[];
  };
  sheets: Array<{ key: string; name: string; description: string; rowCount: number }>;
}

export interface AiReportComparison {
  code: AiReportCode;
  base: { id: string; periodLabel: string | null; subjectLabel: string | null; locale: AiReportLocale; createdAt: string };
  target: { id: string; periodLabel: string | null; subjectLabel: string | null; locale: AiReportLocale; createdAt: string };
  kpiDiffs: Array<{
    id: string;
    label: string;
    unit?: string;
    baseValue: number | null;
    targetValue: number | null;
    delta: number | null;
    deltaPct: number | null;
    baseStatus: string | null;
    targetStatus: string | null;
  }>;
  qualityDiff: {
    l3PlusPct: { base: number | null; target: number | null; delta: number | null };
    evidencePct: { base: number | null; target: number | null; delta: number | null };
    verifiedPct: { base: number | null; target: number | null; delta: number | null };
    gapCount: { base: number; target: number; delta: number };
  };
  gapsResolved: Array<{ group: string; risk: string }>;
  gapsAdded: Array<{ group: string; risk: string }>;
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

/** Cùng quy tắc đặt tên file với máy chủ, ví dụ BC-01_Thang-11-2026_DEMO.xlsx hoặc ..._EN.pdf */
export const aiReportFileName = (
  report: Pick<AiReport, "code" | "periodLabel" | "useSample" | "locale">,
  kind: AiReportFileKind
) =>
  `${[report.code, asciiSlug(report.periodLabel), report.useSample ? "DEMO" : null, report.locale === "en" ? "EN" : null]
    .filter(Boolean)
    .join("_")}.${kind}`;

const fresh = { disableResponseCache: true } as const;
const reportPath = (id: string) => `/ai-reports/${encodeURIComponent(id)}`;

export const aiReportsApi = {
  definitions: (locale?: AiReportLocale) =>
    api.get<AiReportDefinition[]>(locale ? `/ai-reports/definitions?locale=${locale}` : "/ai-reports/definitions", { cacheTtlMs: 300_000 }),
  list: () => api.get<AiReport[]>("/ai-reports", fresh),
  get: (id: string) => api.get<AiReport>(reportPath(id), fresh),
  preview: (id: string) => api.get<AiReportPreview>(`${reportPath(id)}/preview`, fresh),
  compare: (baseId: string, targetId: string) =>
    api.get<AiReportComparison>(
      `/ai-reports/compare?baseId=${encodeURIComponent(baseId)}&targetId=${encodeURIComponent(targetId)}`,
      fresh
    ),
  create: (input: CreateAiReportInput) =>
    api.post<AiReport>("/ai-reports", input),
  reassess: (id: string) => api.post<AiReport>(`${reportPath(id)}/reassess`),
  review: (id: string, name: string) =>
    api.post<AiReport>(`${reportPath(id)}/review`, { name }),
  download: (id: string, kind: AiReportFileKind) =>
    api.get<Blob>(`${reportPath(id)}/files/${kind}`, { responseType: "blob", disableResponseCache: true }),
};
