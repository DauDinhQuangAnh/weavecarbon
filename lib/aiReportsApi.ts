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
  /** Chỉ có ở chi tiết báo cáo (GET /ai-reports/:id); null khi chưa có snapshot. */
  checks?: AiReportChecks | null;
  scan?: AiReportScan | null;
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

// ── Wave B: Controlled External Share Links ─────────────────────────
export interface AiReportShare {
  id: string;
  reportId: string;
  recipientName: string;
  recipientEmail: string | null;
  recipientType: "buyer" | "verifier" | "partner";
  hasPin: boolean;
  watermarkText: string | null;
  maxDownloads: number | null;
  viewCount: number;
  downloadCount: number;
  expiresAt: string;
  revokedAt: string | null;
  lastAccessedAt: string | null;
  createdAt: string;
  token?: string;
  sharePath?: string;
  recentEvents?: Array<{ id: string; event_type: string; file_format: string | null; created_at: string }>;
}

export interface CreateShareInput {
  recipientName: string;
  recipientEmail?: string;
  recipientType?: "buyer" | "verifier" | "partner";
  pin?: string;
  expiresInDays?: number;
  maxDownloads?: number | null;
  watermarkText?: string;
}

export interface PublicSharePayload {
  pinRequired: boolean;
  recipientName?: string;
  recipientType?: string;
  expiresAt?: string;
  disclaimer?: string;
  share?: {
    recipientName: string;
    recipientType: string;
    watermarkText: string | null;
    expiresAt: string;
    maxDownloads: number | null;
    downloadCount: number;
  };
  preview?: {
    id: string;
    code: AiReportCode;
    locale: AiReportLocale;
    title: string;
    periodLabel: string | null;
    subjectLabel: string | null;
    companyName: string | null;
    useSample: boolean;
    hasPdf: boolean;
    hasXlsx: boolean;
    createdAt: string;
    kpis: AiReportPreviewKpi[];
    summary: Array<{ statement: string; status: string; refs: string[] }>;
    answers: Array<{
      questionId: string;
      question: string;
      conclusion: string;
      status: string;
      confidence: string;
      evidence: Array<{ text: string; ref: string | null }>;
    }>;
    quality: {
      l3PlusPct: number | null;
      evidencePct: number | null;
      verifiedPct: number | null;
      assessedItems: number;
      gapCount: number;
    };
  };
}

export const aiReportSharesApi = {
  list: (reportId: string) => api.get<AiReportShare[]>(`${reportPath(reportId)}/shares`, fresh),
  create: (reportId: string, input: CreateShareInput) =>
    api.post<AiReportShare>(`${reportPath(reportId)}/shares`, input),
  revoke: (reportId: string, shareId: string) =>
    api.delete<AiReportShare>(`${reportPath(reportId)}/shares/${encodeURIComponent(shareId)}`),
  publicGet: (token: string, accessToken?: string | null) =>
    api.get<PublicSharePayload>(
      `/ai-reports/public/shares/${encodeURIComponent(token)}${accessToken ? `?accessToken=${encodeURIComponent(accessToken)}` : ""}`,
      fresh
    ),
  publicVerifyPin: (token: string, pin: string) =>
    api.post<{ accessToken: string }>(`/ai-reports/public/shares/${encodeURIComponent(token)}/verify-pin`, { pin }),
  publicDownload: (token: string, format: AiReportFileKind, accessToken?: string | null) =>
    api.get<Blob>(
      `/ai-reports/public/shares/${encodeURIComponent(token)}/download?format=${format}${accessToken ? `&accessToken=${encodeURIComponent(accessToken)}` : ""}`,
      {
        responseType: "blob",
        disableResponseCache: true,
      }
    ),
};

// ── Wave B: Auto-Scheduled AI Reports ───────────────────────────────
export interface AiReportSchedule {
  id: string;
  code: AiReportCode;
  locale: AiReportLocale;
  params: Record<string, unknown>;
  useSample: boolean;
  frequency: "monthly" | "quarterly";
  dayOfMonth: number;
  recipients: string[];
  enabled: boolean;
  nextRunAt: string;
  lastRunAt: string | null;
  lastReportId: string | null;
  lastError?: string | null;
  createdAt: string;
}

export const aiReportSchedulesApi = {
  list: () => api.get<AiReportSchedule[]>("/ai-reports/schedules", fresh),
  create: (input: {
    code: AiReportCode;
    locale?: AiReportLocale;
    frequency: "monthly" | "quarterly";
    dayOfMonth: number;
    useSample?: boolean;
    recipients?: string[];
    params?: Record<string, string>;
  }) => api.post<AiReportSchedule>("/ai-reports/schedules", input),
  update: (id: string, patch: Partial<{ enabled: boolean; frequency: "monthly" | "quarterly"; dayOfMonth: number; locale: AiReportLocale }>) =>
    api.patch<AiReportSchedule>(`/ai-reports/schedules/${encodeURIComponent(id)}`, patch),
  remove: (id: string) => api.delete<{ deleted: boolean }>(`/ai-reports/schedules/${encodeURIComponent(id)}`),
  runDue: () => api.post<{ checked: number; failures?: Array<{ scheduleId: string; reason: string }>; triggered: Array<{ scheduleId: string; code: string; period: string; reportId: string | null }> }>("/ai-reports/schedules/run-due"),
};

// ── Wave B: Proactive Alerts ────────────────────────────────────────
export interface ProactiveAlert {
  id: string;
  alertType: string;
  severity: "info" | "warning" | "critical";
  title: string;
  message: string;
  actionUrl: string;
  metadata: Record<string, unknown>;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export const proactiveAlertsApi = {
  list: (unreadOnly = false) =>
    api.get<{ items: ProactiveAlert[]; unreadCount: number }>(`/ai-reports/alerts${unreadOnly ? "?unreadOnly=true" : ""}`, fresh),
  scan: () => api.post<{ scanned: number; created: number; items: ProactiveAlert[]; unreadCount: number }>("/ai-reports/alerts/scan"),
  markRead: (id: string) => api.patch<ProactiveAlert>(`/ai-reports/alerts/${encodeURIComponent(id)}/read`),
  markAllRead: () => api.patch<{ updated: number }>("/ai-reports/alerts/read-all"),
};

// ── Wave B: Guided Goal Workflows & Global Search ───────────────────
export interface GuidedWorkspaceProfilePayload {
  mode?: "product_export" | "industrial_mrv" | "hybrid";
  industry?: string;
  pilots?: {
    weavenode?: boolean;
    climateRisk?: boolean;
    industryPacks?: boolean;
    extendedExportDocs?: boolean;
    quotaAllowances?: boolean;
  };
  configured?: boolean;
}

export interface GuidedGoalState {
  activeGoal: "mau06" | "pcf_buyer" | "export_dossier" | "weavenode_mrv";
  focusedMode: boolean;
  progressPct: number;
  recommendedRoutes: string[];
  steps: Array<{ id: string; label: string; href: string; completed: boolean }>;
  availableGoals: Array<{ id: string; title: string; description: string; recommendedRoutes: string[] }>;
  workspaceProfile?: GuidedWorkspaceProfilePayload | null;
}

export interface GlobalSearchItem {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  href: string;
}

export const workspaceApi = {
  getGuided: () => api.get<GuidedGoalState>("/ai-reports/workspace/guided", fresh),
  updateGuided: (
    patch: Partial<{
      activeGoal: string;
      focusedMode: boolean;
      completedSteps: string[];
      workspaceProfile: GuidedWorkspaceProfilePayload;
    }>
  ) => api.put<GuidedGoalState>("/ai-reports/workspace/guided", patch),
  search: (q: string) =>
    api.get<{ query: string; items: GlobalSearchItem[] }>(`/ai-reports/workspace/search?q=${encodeURIComponent(q)}`, fresh),
};
