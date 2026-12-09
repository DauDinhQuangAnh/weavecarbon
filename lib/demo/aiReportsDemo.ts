"use client";

import { ApiError } from "@/lib/apiClient";
import { fetchWithPolicy } from "@/lib/http/requestPolicy";
import type { DemoDataset } from "@/lib/demo/schema";
import type { AiReport, AiReportChecks, AiReportCode, AiReportDefinition, AiReportFileKind, AiReportScan } from "@/lib/aiReportsApi";

/**
 * Báo cáo AI trong chế độ Demo: không có máy chủ, nên mỗi báo cáo trả về bộ file mẫu đã sinh sẵn
 * bằng `node scripts/generate-ai-report-samples.js` ở backend (dữ liệu mẫu + bộ đánh giá theo quy tắc).
 */

export const AI_REPORTS_DEMO_ASSET_BASE = "/demo-assets/ai-reports";

type DemoMutate = <T>(mutator: (draft: DemoDataset) => T | Promise<T>) => Promise<T>;

interface DemoParams {
  method: string;
  pathname: string;
  body: unknown;
  getDemoDataset: () => DemoDataset;
  mutateDemoResult: DemoMutate;
}

interface DemoDeps {
  fetchAsset: (url: string) => Promise<Blob>;
  now: () => Date;
}

const MIME: Record<AiReportFileKind, string> = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
};

interface SampleManifestEntry {
  title: string;
  periodLabel: string;
  subjectLabel: string;
  params: Record<string, unknown>;
  aiModel: string;
  checks?: AiReportChecks | null;
  scan?: AiReportScan | null;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const defaultDeps: DemoDeps = {
  fetchAsset: async (url) => {
    const response = await fetchWithPolicy(url, { cache: "no-store" }, { timeoutMs: 15_000 });
    if (!response.ok) throw new ApiError(`Không tải được file mẫu (${response.status}).`, { status: 502, code: "DEMO_ASSET_UNAVAILABLE" });
    return response.blob();
  },
  now: () => new Date(),
};

const assetCache = new Map<string, unknown>();

/** Đọc file JSON trong thư mục mẫu; chỉ lưu đệm khi dùng bộ tải mặc định. */
async function readJsonAsset<T>(name: string, deps: DemoDeps): Promise<T> {
  if (deps === defaultDeps && assetCache.has(name)) return assetCache.get(name) as T;
  const blob = await deps.fetchAsset(`${AI_REPORTS_DEMO_ASSET_BASE}/${name}`);
  const parsed = JSON.parse(await blob.text()) as T;
  if (deps === defaultDeps) assetCache.set(name, parsed);
  return parsed;
}

const readReports = (dataset: DemoDataset): AiReport[] =>
  Array.isArray(dataset.uiState.aiReports) ? (dataset.uiState.aiReports as AiReport[]) : [];

const notFound = () => new ApiError("Không tìm thấy báo cáo.", { status: 404, code: "AI_REPORT_NOT_FOUND" });

function findReport(dataset: DemoDataset, id: string) {
  const report = readReports(dataset).find((r) => r.id === id);
  if (!report) throw notFound();
  return report;
}

async function updateReport(mutate: DemoMutate, id: string, patch: Partial<AiReport>) {
  return mutate((draft) => {
    const reports = readReports(draft);
    const index = reports.findIndex((r) => r.id === id);
    if (index < 0) throw notFound();
    const next = { ...reports[index], ...patch };
    draft.uiState = { ...draft.uiState, aiReports: reports.map((r, i) => (i === index ? next : r)) };
    return next;
  });
}

export async function handleAiReportsDemo(
  { method, pathname, body, getDemoDataset, mutateDemoResult }: DemoParams,
  deps: DemoDeps = defaultDeps
): Promise<{ handled: true; value: unknown } | null> {
  if (!pathname.startsWith("/ai-reports")) return null;
  const payload = isObject(body) ? body : {};

  if (method === "GET" && pathname === "/ai-reports/definitions") {
    return { handled: true, value: await readJsonAsset<AiReportDefinition[]>("definitions.json", deps) };
  }

  if (method === "GET" && pathname === "/ai-reports") {
    return { handled: true, value: readReports(getDemoDataset()) };
  }

  if (method === "POST" && pathname === "/ai-reports") {
    const code = String(payload.code || "") as AiReportCode;
    const manifest = await readJsonAsset<Record<string, SampleManifestEntry>>("samples.json", deps);
    const labels = manifest[code];
    if (!labels) throw new ApiError("Loại báo cáo không tồn tại.", { status: 400, code: "AI_REPORT_UNKNOWN" });
    if (payload.useSample !== true) {
      throw new ApiError(
        "Chế độ Demo chỉ tạo được báo cáo từ dữ liệu mẫu. Hãy bật “Dùng dữ liệu mẫu”, hoặc đăng nhập tài khoản thật để dùng dữ liệu của doanh nghiệp.",
        { status: 422, code: "AI_REPORT_DEMO_SAMPLE_ONLY" }
      );
    }
    const createdAt = deps.now().toISOString();
    const report: AiReport = {
      id: `demo-ai-${code.toLowerCase()}-${deps.now().getTime().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      code,
      title: labels.title,
      status: "completed",
      params: labels.params,
      useSample: true,
      periodLabel: labels.periodLabel,
      subjectLabel: labels.subjectLabel,
      errorCode: null,
      errorMessage: null,
      hasXlsx: true,
      hasPdf: true,
      aiProvider: "sample",
      aiModel: labels.aiModel,
      removedAnswers: 0,
      reviewedBy: null,
      reviewedAt: null,
      createdAt,
      completedAt: createdAt,
    };
    await mutateDemoResult((draft) => {
      draft.uiState = { ...draft.uiState, aiReports: [report, ...readReports(draft)].slice(0, 50) };
      return report;
    });
    return { handled: true, value: report };
  }

  const fileMatch = pathname.match(/^\/ai-reports\/([^/]+)\/files\/([^/]+)$/);
  if (method === "GET" && fileMatch) {
    const kind = fileMatch[2] as AiReportFileKind;
    if (!MIME[kind]) throw new ApiError("Chỉ hỗ trợ file xlsx hoặc pdf.", { status: 400, code: "AI_REPORT_INVALID_FILE" });
    const report = findReport(getDemoDataset(), decodeURIComponent(fileMatch[1]));
    const blob = await deps.fetchAsset(`${AI_REPORTS_DEMO_ASSET_BASE}/${report.code}-mau.${kind}`);
    return { handled: true, value: blob.type === MIME[kind] ? blob : new Blob([blob], { type: MIME[kind] }) };
  }

  const actionMatch = pathname.match(/^\/ai-reports\/([^/]+)\/(reassess|review)$/);
  if (method === "POST" && actionMatch) {
    const id = decodeURIComponent(actionMatch[1]);
    findReport(getDemoDataset(), id);
    if (actionMatch[2] === "reassess") {
      return { handled: true, value: await updateReport(mutateDemoResult, id, { status: "completed", completedAt: deps.now().toISOString() }) };
    }
    const name = String(payload.name || "").trim();
    if (!name || name.length > 120) {
      throw new ApiError("Tên người xem phải có từ 1 đến 120 ký tự.", { status: 422, code: "AI_REPORT_INVALID_REVIEWER" });
    }
    return { handled: true, value: await updateReport(mutateDemoResult, id, { reviewedBy: name, reviewedAt: deps.now().toISOString() }) };
  }

  const detailMatch = pathname.match(/^\/ai-reports\/([^/]+)$/);
  if (method === "GET" && detailMatch) {
    const report = findReport(getDemoDataset(), decodeURIComponent(detailMatch[1]));
    // Như máy chủ: chi tiết kèm kiểm tra phát hành + số liệu đã quét, lấy từ manifest mẫu đã sinh sẵn.
    const sample = (await readJsonAsset<Record<string, SampleManifestEntry>>("samples.json", deps))[report.code];
    return { handled: true, value: { ...report, checks: sample?.checks ?? null, scan: sample?.scan ?? null } };
  }

  return null;
}
