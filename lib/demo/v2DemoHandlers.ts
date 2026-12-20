"use client";

import type { DemoDataset } from "@/lib/demo/schema";
import { fetchWithPolicy } from "@/lib/http/requestPolicy";
import { getDemoEvidenceDocuments, resolveDemoEvidencePdfUrl } from "@/lib/demo/domain/operations";
import { buildDemoChatAnswer } from "@/lib/demo/demoChat";
import { INDUSTRIAL_CORE_DEMO_REGISTRY } from "@/lib/industrialCoreApi";
import { handleAiReportsDemo } from "@/lib/demo/aiReportsDemo";
import type {
  IntakeDocumentType,
  OcrIntakeDraft,
  SmartImportDomain,
  SmartImportJob,
  WhatIfLevers,
  WhatIfSimulationResult,
} from "@/lib/waveCApi";

type DemoMutate = <T>(mutator: (draft: DemoDataset) => T | Promise<T>) => Promise<T>;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const fetchLocalDemoPdfBlob = async (pdfUrl: string): Promise<Blob> => {
  const response = await fetchWithPolicy(pdfUrl, { cache: "no-store" }, { timeoutMs: 15_000 });
  if (!response.ok) {
    throw new Error(`Không thể tải tài liệu mẫu (${response.status}).`);
  }
  const blob = await response.blob();
  return blob.type === "application/pdf"
    ? blob
    : new Blob([blob], { type: "application/pdf" });
};

interface DemoChatConversation {
  id: string;
  title: string;
  preview: string;
  created_at: string;
  updated_at: string;
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    created_at: string;
  }>;
}

const getDemoConversations = (dataset: DemoDataset): DemoChatConversation[] => {
  const existing = dataset.uiState.demoChatConversations;
  if (Array.isArray(existing)) {
    return existing as DemoChatConversation[];
  }
  return [];
};

const round1 = (value: number): number => Math.round(value * 10) / 10;
const round2 = (value: number): number => Math.round(value * 100) / 100;

const clampPct = (value: unknown, fallback = 0): number => {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(100, Math.max(0, numeric));
};

const readNumericOverride = (
  source: Record<string, unknown> | undefined,
  key: string,
  fallback: number
): number => {
  if (!source) return fallback;
  const numeric = Number(source[key]);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : fallback;
};

export function computeDemoWhatIfSimulation(
  inputLevers: Partial<WhatIfLevers>,
  baselineOverride?: Record<string, unknown>
): WhatIfSimulationResult {
  const levers: WhatIfLevers = {
    solarElectricitySharePct: clampPct(inputLevers.solarElectricitySharePct, 0),
    recycledFiberSharePct: clampPct(inputLevers.recycledFiberSharePct, 0),
    seaRailShiftPct: clampPct(inputLevers.seaRailShiftPct, 0),
    biomassBoilerShiftPct: clampPct(inputLevers.biomassBoilerShiftPct, 0),
  };

  const scope1FuelTco2e = readNumericOverride(baselineOverride, "scope1FuelTco2e", 420);
  const scope2ElectricityTco2e = readNumericOverride(baselineOverride, "scope2ElectricityTco2e", 1180);
  const scope12Tco2e = round1(scope1FuelTco2e + scope2ElectricityTco2e);
  const materialsTco2e = readNumericOverride(baselineOverride, "materialsTco2e", 1850);
  const transportTco2e = readNumericOverride(baselineOverride, "transportTco2e", 350);
  const totalTco2e = round1(scope12Tco2e + materialsTco2e + transportTco2e);
  const pcfKgPerUnit = readNumericOverride(baselineOverride, "pcfKgPerUnit", 14.8);
  const quotaCapTco2e = readNumericOverride(baselineOverride, "quotaCapTco2e", 1150);
  const mitigationTargetTco2e = readNumericOverride(baselineOverride, "mitigationTargetTco2e", 1100);
  const baselineQuotaDelta = round1(quotaCapTco2e - scope12Tco2e);

  const solarSavedTco2e = round1(scope2ElectricityTco2e * (levers.solarElectricitySharePct / 100) * 0.85);
  const recycledFiberSavedTco2e = round1(materialsTco2e * (levers.recycledFiberSharePct / 100) * 0.52);
  const seaRailSavedTco2e = round1(transportTco2e * (levers.seaRailShiftPct / 100) * 0.65);
  const biomassSavedTco2e = round1(scope1FuelTco2e * (levers.biomassBoilerShiftPct / 100) * 0.78);

  const projectedScope1 = round1(Math.max(0, scope1FuelTco2e - biomassSavedTco2e));
  const projectedScope2 = round1(Math.max(0, scope2ElectricityTco2e - solarSavedTco2e));
  const projectedScope12 = round1(projectedScope1 + projectedScope2);
  const projectedMaterials = round1(Math.max(0, materialsTco2e - recycledFiberSavedTco2e));
  const projectedTransport = round1(Math.max(0, transportTco2e - seaRailSavedTco2e));
  const projectedTotal = round1(projectedScope12 + projectedMaterials + projectedTransport);

  const reductionTco2e = round1(Math.max(0, totalTco2e - projectedTotal));
  const reductionPct = totalTco2e > 0 ? round1((reductionTco2e / totalTco2e) * 100) : 0;
  const projectedPcf =
    totalTco2e > 0 ? round2(pcfKgPerUnit * (projectedTotal / totalTco2e)) : pcfKgPerUnit;
  const projectedQuotaDelta = round1(quotaCapTco2e - projectedScope12);
  const quotaStatus: "surplus" | "deficit" = projectedQuotaDelta >= 0 ? "surplus" : "deficit";
  const targetRemainingTco2e = round1(Math.max(0, mitigationTargetTco2e - reductionTco2e));
  const targetAchieved = targetRemainingTco2e <= 0;

  return {
    isHypothetical: true,
    disclaimer:
      "Kết quả mô phỏng giả định (Demo ngoại tuyến) dùng để hoạch định kịch bản giảm phát thải, không ghi đè sổ kiểm kê chính thức.",
    levers,
    baseline: {
      scope1FuelTco2e,
      scope2ElectricityTco2e,
      scope12Tco2e,
      materialsTco2e,
      transportTco2e,
      totalTco2e,
      pcfKgPerUnit,
      quotaDeltaTco2e: baselineQuotaDelta,
      mitigationTargetTco2e,
    },
    projected: {
      scope1FuelTco2e: projectedScope1,
      scope2ElectricityTco2e: projectedScope2,
      scope12Tco2e: projectedScope12,
      materialsTco2e: projectedMaterials,
      transportTco2e: projectedTransport,
      totalTco2e: projectedTotal,
      reductionTco2e,
      reductionPct,
      pcfKgPerUnit: projectedPcf,
      quotaDeltaTco2e: projectedQuotaDelta,
      quotaStatus,
      targetRemainingTco2e,
      targetAchieved,
      breakdown: {
        solarSavedTco2e,
        recycledFiberSavedTco2e,
        seaRailSavedTco2e,
        biomassSavedTco2e,
      },
    },
  };
}

interface StoredWhatIfSimulation {
  id: string;
  name: string;
  savedScenarioId: string | null;
  createdAt: string;
  projected: WhatIfSimulationResult["projected"];
}

const getDemoSimulations = (dataset: DemoDataset): StoredWhatIfSimulation[] => {
  const existing = dataset.uiState.whatIfSimulations;
  return Array.isArray(existing) ? (existing as StoredWhatIfSimulation[]) : [];
};

const SEED_OCR_DRAFTS: readonly OcrIntakeDraft[] = [
  {
    id: "ocr-demo-evn-2026-10",
    documentType: "electricity_invoice",
    filename: "hoa_don_evnspc_10_2026.pdf",
    mimeType: "application/pdf",
    fileSha256: "demo-sha256-evn-2026-10",
    fileSizeBytes: 148200,
    extractedFields: {
      provider: "EVNSPC",
      invoiceNumber: "EVN-2026-1042",
      billingMonth: "2026-10",
      facilityName: "Nhà máy Bình Dương (Demo)",
      quantity: 36200,
      unit: "kWh",
      emissionFactorKgPerUnit: 0.6766,
      estimatedTco2e: 24.49,
    },
    confidenceScore: 0.96,
    warnings: [],
    status: "pending_review",
    reviewedByName: null,
    promotedTargetTable: null,
    promotedRecordId: null,
    promotedAt: null,
    createdAt: "2026-11-02T08:30:00.000Z",
  },
];

const getDemoOcrDrafts = (dataset: DemoDataset): OcrIntakeDraft[] => {
  const existing = dataset.uiState.ocrIntakeDrafts;
  if (Array.isArray(existing)) {
    return existing as OcrIntakeDraft[];
  }
  return [...SEED_OCR_DRAFTS];
};

const parseIntakeDocumentType = (value: unknown): IntakeDocumentType => {
  if (value === "fuel_invoice" || value === "packing_list") return value;
  return "electricity_invoice";
};

const parseQuantityFromText = (rawText: string, fallback: number): number => {
  const match = rawText.match(/([\d]+(?:[.,][\d]{3})*(?:[.,]\d+)?)\s*(?:kwh|mwh|lít|lit|kg|m3|tấn|tan)/i);
  if (!match) return fallback;
  const rawNum = match[1];
  // Vietnamese formatting commonly uses dots for thousands (e.g. 38.500 or 12.500)
  const normalized =
    rawNum.includes(".") && !rawNum.includes(",") && /\.\d{3}$/.test(rawNum)
      ? rawNum.replace(/\./g, "")
      : rawNum.replace(/,/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parseBillingMonthFromText = (rawText: string): string => {
  const isoMatch = rawText.match(/\b(20\d{2})-(0[1-9]|1[0-2])\b/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}`;
  const vnMatch = rawText.match(/\b\d{1,2}\/(0[1-9]|1[0-2])\/(20\d{2})\b/);
  if (vnMatch) return `${vnMatch[2]}-${vnMatch[1]}`;
  return "2026-11";
};

const buildDemoOcrDraft = (
  payload: Record<string, unknown>,
  nowIso: string
): OcrIntakeDraft => {
  const docType = parseIntakeDocumentType(payload.documentType);
  const filename = String(payload.filename || "hoa_don_evn_11_2026.txt").trim() || "hoa_don_evn_11_2026.txt";
  const rawText = String(payload.rawText || "");
  const billingMonth = parseBillingMonthFromText(rawText);
  const invoiceMatch = rawText.match(/\b((?:EVN|HD|DO|LPG|PL)[A-Z0-9-]{3,})\b/i);
  const defaultUnit =
    docType === "fuel_invoice" ? "Lít" : docType === "packing_list" ? "kg" : "kWh";
  const defaultQty =
    docType === "fuel_invoice" ? 1250 : docType === "packing_list" ? 8400 : 38500;
  const quantity = parseQuantityFromText(rawText, defaultQty);
  const ef = docType === "fuel_invoice" ? 2.68 : docType === "packing_list" ? 3.2 : 0.6766;
  const estimatedTco2e = round2((quantity * ef) / 1000);
  const provider =
    docType === "fuel_invoice"
      ? "Petrolimex"
      : docType === "packing_list"
        ? "Sợi Xanh VN"
        : "EVNSPC";

  return {
    id: `ocr-demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    documentType: docType,
    filename,
    mimeType: String(payload.mimeType || "text/plain"),
    fileSha256: `demo-sha256-${Date.now().toString(36)}`,
    fileSizeBytes: Math.max(256, rawText.length * 2),
    extractedFields: {
      provider,
      invoiceNumber: invoiceMatch?.[1] ?? `EVN-${billingMonth.replace("-", "")}-1109`,
      billingMonth,
      facilityName: "Nhà máy Bình Dương (Demo)",
      quantity,
      unit: defaultUnit,
      emissionFactorKgPerUnit: ef,
      estimatedTco2e,
    },
    confidenceScore: rawText.trim().length > 20 ? 0.96 : 0.91,
    warnings:
      rawText.trim().length < 20
        ? ["Văn bản ngắn — vui lòng rà soát kỳ hóa đơn và sản lượng trước khi ghi sổ."]
        : [],
    status: "pending_review",
    reviewedByName: null,
    promotedTargetTable: null,
    promotedRecordId: null,
    promotedAt: null,
    createdAt: nowIso,
  };
};

const targetTableForDocType = (docType: IntakeDocumentType): string => {
  if (docType === "fuel_invoice") return "fuel_invoices";
  if (docType === "packing_list") return "packing_lists";
  return "electricity_invoices";
};

const getDemoSmartImportJobs = (dataset: DemoDataset): SmartImportJob[] => {
  const existing = dataset.uiState.smartImportJobs;
  return Array.isArray(existing) ? (existing as SmartImportJob[]) : [];
};

export async function handleB2BDemoV2Endpoint(params: {
  method: string;
  pathname: string;
  body: unknown;
  getDemoDataset: () => DemoDataset;
  mutateDemoResult: DemoMutate;
}): Promise<{ handled: true; value: unknown } | null> {
  const { method, pathname, body, getDemoDataset, mutateDemoResult } = params;
  const payload = isObject(body) ? body : {};

  // ── Báo cáo AI (Đợt 1): file mẫu sinh sẵn ──────────────────────────
  const aiReports = await handleAiReportsDemo({ method, pathname, body, getDemoDataset, mutateDemoResult });
  if (aiReports) return aiReports;

  // ── Wave D: What-If Carbon Simulator (Offline Demo) ────────────────
  if (method === "POST" && pathname === "/ai-reports/workspace/simulations/what-if") {
    const rawLevers = isObject(payload.levers) ? (payload.levers as Partial<WhatIfLevers>) : {};
    const baselineOverride = isObject(payload.baseline) ? payload.baseline : undefined;
    const computed = computeDemoWhatIfSimulation(rawLevers, baselineOverride);

    if (payload.save === true) {
      const savedEntry = await mutateDemoResult((dataset) => {
        const nowIso = new Date().toISOString();
        const id = `sim-demo-${Date.now().toString(36)}`;
        const name = String(payload.name || "Kịch bản What-If (Demo)").trim() || "Kịch bản What-If (Demo)";
        const record: StoredWhatIfSimulation = {
          id,
          name,
          savedScenarioId: null,
          createdAt: nowIso,
          projected: computed.projected,
        };
        const list = [record, ...getDemoSimulations(dataset)].slice(0, 30);
        dataset.uiState = { ...dataset.uiState, whatIfSimulations: list };
        return { id, name, savedScenarioId: null, createdAt: nowIso };
      });
      return { handled: true, value: { ...computed, saved: savedEntry } };
    }

    return { handled: true, value: computed };
  }

  if (method === "GET" && pathname === "/ai-reports/workspace/simulations") {
    return { handled: true, value: getDemoSimulations(getDemoDataset()) };
  }

  if (
    method === "POST" &&
    /^\/ai-reports\/workspace\/simulations\/[^/]+\/save-as-scenario$/.test(pathname)
  ) {
    const match = pathname.match(/^\/ai-reports\/workspace\/simulations\/([^/]+)\/save-as-scenario$/);
    const simId = decodeURIComponent(match?.[1] || "");
    const scenarioReference = `KB-DEMO-${new Date().getFullYear()}-${String(
      (getDemoSimulations(getDemoDataset()).length || 1)
    ).padStart(2, "0")}`;
    await mutateDemoResult((dataset) => {
      const next = getDemoSimulations(dataset).map((item) =>
        item.id === simId ? { ...item, savedScenarioId: scenarioReference } : item
      );
      dataset.uiState = { ...dataset.uiState, whatIfSimulations: next };
      return { scenarioReference };
    });
    return { handled: true, value: { scenarioReference } };
  }

  // ── Wave C: OCR Document Intake (Offline Demo) ─────────────────────
  if (
    method === "GET" &&
    (pathname === "/ai-reports/workspace/intake" || pathname === "/ai-reports/workspace/intake/ocr")
  ) {
    return { handled: true, value: getDemoOcrDrafts(getDemoDataset()) };
  }

  if (
    method === "POST" &&
    (pathname === "/ai-reports/workspace/intake/extract" ||
      pathname === "/ai-reports/workspace/intake/ocr/extract")
  ) {
    const created = await mutateDemoResult((dataset) => {
      const draft = buildDemoOcrDraft(payload, new Date().toISOString());
      const next = [draft, ...getDemoOcrDrafts(dataset)].slice(0, 30);
      dataset.uiState = { ...dataset.uiState, ocrIntakeDrafts: next };
      return draft;
    });
    return { handled: true, value: created };
  }

  if (
    method === "POST" &&
    (/^\/ai-reports\/workspace\/intake\/[^/]+\/confirm-promote$/.test(pathname) ||
      /^\/ai-reports\/workspace\/intake\/ocr\/[^/]+\/confirm$/.test(pathname))
  ) {
    const match = pathname.match(
      /^\/ai-reports\/workspace\/intake\/(?:ocr\/)?([^/]+)\/(?:confirm-promote|confirm)$/
    );
    const draftId = decodeURIComponent(match?.[1] || "");
    const updated = await mutateDemoResult((dataset) => {
      const nowIso = new Date().toISOString();
      const drafts = getDemoOcrDrafts(dataset);
      const idx = drafts.findIndex((d) => d.id === draftId);
      const base = idx >= 0 ? drafts[idx] : drafts[0];
      if (!base) {
        return buildDemoOcrDraft(payload, nowIso);
      }
      const mergedFields = isObject(payload.fields)
        ? { ...base.extractedFields, ...payload.fields }
        : base.extractedFields;
      const promoted: OcrIntakeDraft = {
        ...base,
        extractedFields: mergedFields,
        status: "promoted",
        reviewedByName: String(payload.reviewedByName || "Người dùng Demo").trim() || "Người dùng Demo",
        promotedTargetTable: targetTableForDocType(base.documentType),
        promotedRecordId: `demo-rec-${Date.now().toString(36)}`,
        promotedAt: nowIso,
      };
      const next =
        idx >= 0
          ? drafts.map((d, i) => (i === idx ? promoted : d))
          : [promoted, ...drafts];
      dataset.uiState = { ...dataset.uiState, ocrIntakeDrafts: next };
      return promoted;
    });
    return { handled: true, value: updated };
  }

  if (
    method === "DELETE" &&
    /^\/ai-reports\/workspace\/intake\/(?:ocr\/)?[^/]+$/.test(pathname)
  ) {
    const match = pathname.match(/^\/ai-reports\/workspace\/intake\/(?:ocr\/)?([^/]+)$/);
    const draftId = decodeURIComponent(match?.[1] || "");
    const discarded = await mutateDemoResult((dataset) => {
      const drafts = getDemoOcrDrafts(dataset);
      const target = drafts.find((d) => d.id === draftId) ?? null;
      dataset.uiState = {
        ...dataset.uiState,
        ocrIntakeDrafts: drafts.filter((d) => d.id !== draftId),
      };
      return target ? { ...target, status: "discarded" as const } : { id: draftId, status: "discarded" as const };
    });
    return { handled: true, value: discarded };
  }

  // ── Wave C: Smart Excel/CSV Import (Offline Demo) ──────────────────
  if (method === "GET" && pathname === "/ai-reports/workspace/smart-import/jobs") {
    return { handled: true, value: getDemoSmartImportJobs(getDemoDataset()) };
  }

  if (method === "GET" && /^\/ai-reports\/workspace\/smart-import\/template\/[^/]+$/.test(pathname)) {
    const csv = "billing_month,facility_name,invoice_number,kwh,provider\n01/11/2026,Nhà máy Bình Dương,EVN-1101,38500,EVNSPC\n";
    return { handled: true, value: new Blob([csv], { type: "text/csv;charset=utf-8" }) };
  }

  if (method === "POST" && pathname === "/ai-reports/workspace/smart-import/validate") {
    const domain = String(payload.domain || "electricity_invoices") as SmartImportDomain;
    const filename = String(payload.filename || `${domain}_upload.csv`);
    const csvText = String(payload.csvText || "").trim();
    const lines = csvText ? csvText.split(/\r?\n/).filter((l) => l.trim().length > 0) : [];
    const dataRows = Math.max(0, lines.length - 1);
    const created = await mutateDemoResult((dataset) => {
      const job: SmartImportJob = {
        id: `si-demo-${Date.now().toString(36)}`,
        domain,
        filename,
        status: "validated",
        totalRows: dataRows || 1,
        validRows: dataRows || 1,
        errorRows: 0,
        committedCount: 0,
        committedAt: null,
        createdAt: new Date().toISOString(),
        previewRows: [],
        rowErrors: [],
      };
      dataset.uiState = {
        ...dataset.uiState,
        smartImportJobs: [job, ...getDemoSmartImportJobs(dataset)].slice(0, 20),
      };
      return job;
    });
    return { handled: true, value: created };
  }

  if (method === "POST" && /^\/ai-reports\/workspace\/smart-import\/jobs\/[^/]+\/commit$/.test(pathname)) {
    const match = pathname.match(/^\/ai-reports\/workspace\/smart-import\/jobs\/([^/]+)\/commit$/);
    const jobId = decodeURIComponent(match?.[1] || "");
    const committed = await mutateDemoResult((dataset) => {
      const jobs = getDemoSmartImportJobs(dataset);
      const found = jobs.find((j) => j.id === jobId);
      const nowIso = new Date().toISOString();
      const updatedJob: SmartImportJob = found
        ? { ...found, status: "committed", committedCount: found.validRows, committedAt: nowIso }
        : {
            id: jobId,
            domain: "electricity_invoices",
            filename: "demo_upload.csv",
            status: "committed",
            totalRows: 1,
            validRows: 1,
            errorRows: 0,
            committedCount: 1,
            committedAt: nowIso,
            createdAt: nowIso,
          };
      dataset.uiState = {
        ...dataset.uiState,
        smartImportJobs: jobs.map((j) => (j.id === jobId ? updatedJob : j)),
      };
      return { job: updatedJob, idempotentReplay: false };
    });
    return { handled: true, value: committed };
  }

  if (method === "GET" && /^\/ai-reports\/workspace\/smart-import\/jobs\/[^/]+\/error-file$/.test(pathname)) {
    return { handled: true, value: new Blob(["row,error\n"], { type: "text/csv;charset=utf-8" }) };
  }

  // ── Evidence v2: Download authentic demo PDF ───────────────────────
  if (method === "GET" && /^\/evidence\/[^/]+\/download$/.test(pathname)) {
    const match = pathname.match(/^\/evidence\/([^/]+)\/download$/);
    const evidenceId = decodeURIComponent(match?.[1] || "");
    const dataset = getDemoDataset();
    const uploaded = Array.isArray(dataset.uiState.uploadedEvidence)
      ? (dataset.uiState.uploadedEvidence as Array<{ id?: string; kind?: string; fileUrl?: string }>)
      : [];
    const customDoc = uploaded.find((d) => d.id === evidenceId);
    const seedDoc = getDemoEvidenceDocuments(dataset).find((d) => d.id === evidenceId);
    const pdfUrl = resolveDemoEvidencePdfUrl(customDoc || seedDoc || null);
    const blob = await fetchLocalDemoPdfBlob(pdfUrl);
    return { handled: true, value: blob };
  }

  // ── Evidence v2: Product-linked evidence ───────────────────────────
  if (method === "GET" && /^\/evidence\/product\/[^/]+$/.test(pathname)) {
    const match = pathname.match(/^\/evidence\/product\/([^/]+)$/);
    const productId = decodeURIComponent(match?.[1] || "");
    const dataset = getDemoDataset();
    const allDocs = getDemoEvidenceDocuments(dataset);
    const filtered = allDocs.filter((d) => !productId || d.productId === productId);
    return { handled: true, value: { items: filtered.length ? filtered : allDocs.slice(0, 3) } };
  }

  // ── Evidence v2: Confirm & Lock persisted in sessionStorage ────────
  if (method === "POST" && /^\/evidence\/[^/]+\/(confirm|lock)$/.test(pathname)) {
    const match = pathname.match(/^\/evidence\/([^/]+)\/(confirm|lock)$/);
    const evidenceId = decodeURIComponent(match?.[1] || "");
    const result = await mutateDemoResult((dataset) => {
      const confirmedMap = isObject(dataset.uiState.confirmedEvidenceStatus)
        ? { ...(dataset.uiState.confirmedEvidenceStatus as Record<string, string>) }
        : {};
      confirmedMap[evidenceId] = "locked";
      const uploaded = Array.isArray(dataset.uiState.uploadedEvidence)
        ? (dataset.uiState.uploadedEvidence as Array<Record<string, unknown>>).map((doc) =>
            doc.id === evidenceId ? { ...doc, status: "locked" } : doc
          )
        : dataset.uiState.uploadedEvidence;
      dataset.uiState = {
        ...dataset.uiState,
        confirmedEvidenceStatus: confirmedMap,
        ...(uploaded ? { uploadedEvidence: uploaded } : {}),
      };
      return { success: true, id: evidenceId, status: "locked" };
    });
    return { handled: true, value: result };
  }

  // ── Evidence v2: Activity Promotion Panel endpoints (0 x 501) ──────
  if (method === "GET" && /^\/evidence\/[^/]+\/extraction-reviews$/.test(pathname)) {
    return { handled: true, value: [] };
  }
  if (method === "GET" && /^\/evidence\/[^/]+\/activity-candidates$/.test(pathname)) {
    return { handled: true, value: [] };
  }
  if (method === "GET" && /^\/evidence\/[^/]+\/extraction-reviews\/[^/]+\/activity-promotion-suggestions$/.test(pathname)) {
    return { handled: true, value: null };
  }

  // ── Industrial Core read endpoints (for modals/panels in Demo) ─────
  if (method === "GET" && pathname === "/industrial-core/capabilities") {
    return { handled: true, value: INDUSTRIAL_CORE_DEMO_REGISTRY };
  }
  if (method === "GET" && pathname === "/industrial-core/facilities") {
    return {
      handled: true,
      value: [
        {
          id: "fac-demo-01",
          facilityReference: "FAC-DEMO-BD01",
          revision: 1,
          name: "Nhà máy Bình Dương (Demo)",
          countryCode: "VN",
          timezone: "Asia/Ho_Chi_Minh",
          lifecycleStatus: "active",
          boundaryNotes: "Cơ sở sản xuất chính trong phiên Demo",
          metadata: {},
          createdAt: new Date().toISOString(),
        },
      ],
    };
  }
  if (method === "GET" && pathname === "/industrial-core/processes") {
    return { handled: true, value: [] };
  }
  if (method === "GET" && pathname === "/industrial-core/measurement-points") {
    return { handled: true, value: [] };
  }
  if (method === "GET" && pathname === "/industrial-core/activities") {
    return { handled: true, value: [] };
  }

  // ── Export v2 Configuration & DPP Locks ────────────────────────────
  if (method === "GET" && pathname === "/export/configuration") {
    const dataset = getDemoDataset();
    const stored = isObject(dataset.uiState.exportConfigV2) ? dataset.uiState.exportConfigV2 : null;
    return {
      handled: true,
      value: stored || {
        customsDeclarationNo: "306849201140",
        poContractId: "PO-EU-2026-9941",
        billOfLadingNo: "ONEVNHCM26118842",
        containerNo: "MSKU9012445",
        barcodeStandard: "GS1-Digital",
        buyerBrand: "Nordic Industrial Buyers GmbH",
        buyerWebhookUrl: "",
      },
    };
  }
  if (method === "PUT" && pathname === "/export/configuration") {
    const saved = await mutateDemoResult((dataset) => {
      dataset.uiState = { ...dataset.uiState, exportConfigV2: payload };
      return payload;
    });
    return { handled: true, value: saved };
  }
  if (method === "GET" && pathname === "/export/dpp-locks") {
    const dataset = getDemoDataset();
    const locks = Array.isArray(dataset.uiState.dppLocks) ? dataset.uiState.dppLocks : [];
    return { handled: true, value: { items: locks } };
  }
  if (method === "POST" && pathname === "/export/dpp-locks") {
    const created = await mutateDemoResult((dataset) => {
      const locks = Array.isArray(dataset.uiState.dppLocks) ? [...dataset.uiState.dppLocks] : [];
      const entry = {
        id: `dpp-lock-demo-${Date.now()}`,
        ...payload,
        lockedAt: new Date().toISOString(),
        status: "locked",
      };
      dataset.uiState = { ...dataset.uiState, dppLocks: [entry, ...locks] };
      return entry;
    });
    return { handled: true, value: created };
  }
  if (method === "POST" && pathname === "/export/buyer-webhook-payload") {
    return { handled: true, value: { ok: true, simulated: true, receivedAt: new Date().toISOString() } };
  }

  // ── Reports v2 Snapshots, Audit Packs & Download ───────────────────
  if (method === "GET" && pathname === "/reports/v2/snapshots") {
    const dataset = getDemoDataset();
    const snaps = Array.isArray(dataset.uiState.reportSnapshots) ? dataset.uiState.reportSnapshots : [];
    return { handled: true, value: { items: snaps } };
  }
  if (method === "POST" && pathname === "/reports/v2/snapshots") {
    const created = await mutateDemoResult((dataset) => {
      const snaps = Array.isArray(dataset.uiState.reportSnapshots) ? [...dataset.uiState.reportSnapshots] : [];
      const entry = {
        id: `snap-demo-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString(),
        status: "locked",
      };
      dataset.uiState = { ...dataset.uiState, reportSnapshots: [entry, ...snaps] };
      return entry;
    });
    return { handled: true, value: created };
  }
  if (method === "GET" && pathname.startsWith("/reports/v2/audit-packs")) {
    return { handled: true, value: { items: [] } };
  }
  if (method === "GET" && pathname.startsWith("/reports/corporate-ghg-inventories")) {
    return { handled: true, value: { items: [] } };
  }
  if (method === "GET" && pathname.startsWith("/reports/eu-textile-epr")) {
    return { handled: true, value: { items: [] } };
  }
  if (method === "GET" && pathname.startsWith("/export/shipments/")) {
    return { handled: true, value: { items: [], readiness: { status: "ready", requirements: [] } } };
  }
  if (method === "GET" && /^\/reports\/[^/]+\/download$/.test(pathname)) {
    const blob = await fetchLocalDemoPdfBlob("/demo-assets/documents/eia-vn.pdf");
    return { handled: true, value: blob };
  }

  // ── Chat v2 Conversations & Messages (Local Weavey Demo) ───────────
  if (method === "GET" && pathname === "/chat/settings") {
    return {
      handled: true,
      value: {
        configured: true,
        provider: "demo_local",
        collection_name: "weaveCarbon_demo",
        can_edit: false,
      },
    };
  }
  if (method === "GET" && pathname === "/chat/conversations") {
    const list = getDemoConversations(getDemoDataset()).map((conv) => ({
      id: conv.id,
      title: conv.title,
      preview: conv.preview,
      created_at: conv.created_at,
      updated_at: conv.updated_at,
    }));
    return { handled: true, value: { items: list, pagination: { page: 1, page_size: 20, total: list.length } } };
  }
  if (method === "POST" && pathname === "/chat/conversations") {
    const created = await mutateDemoResult((dataset) => {
      const now = new Date().toISOString();
      const conv: DemoChatConversation = {
        id: `conv-demo-${Date.now()}`,
        title: String(payload.title || "Cuộc trò chuyện Demo"),
        preview: "",
        created_at: now,
        updated_at: now,
        messages: [],
      };
      dataset.uiState = {
        ...dataset.uiState,
        demoChatConversations: [conv, ...getDemoConversations(dataset)],
      };
      return conv;
    });
    return { handled: true, value: created };
  }
  if (method === "GET" && /^\/chat\/conversations\/[^/]+$/.test(pathname)) {
    const match = pathname.match(/^\/chat\/conversations\/([^/]+)$/);
    const convId = decodeURIComponent(match?.[1] || "");
    const conv = getDemoConversations(getDemoDataset()).find((c) => c.id === convId);
    return {
      handled: true,
      value: conv || { id: convId, title: "Weavey Demo", messages: [] },
    };
  }
  if (method === "DELETE" && /^\/chat\/conversations\/[^/]+$/.test(pathname)) {
    const match = pathname.match(/^\/chat\/conversations\/([^/]+)$/);
    const convId = decodeURIComponent(match?.[1] || "");
    await mutateDemoResult((dataset) => {
      dataset.uiState = {
        ...dataset.uiState,
        demoChatConversations: getDemoConversations(dataset).filter((c) => c.id !== convId),
      };
      return { deleted: true };
    });
    return { handled: true, value: { deleted: true } };
  }
  if (method === "POST" && pathname === "/chat/messages") {
    const content = String(payload.content || payload.message || payload.query || "").trim();
    const requestedConvId = String(payload.conversation_id || payload.conversationId || "").trim();
    const result = await mutateDemoResult((dataset) => {
      const now = new Date().toISOString();
      const answer = buildDemoChatAnswer(
        content,
        (dataset.products || []) as Parameters<typeof buildDemoChatAnswer>[1]
      );
      const userMsg = { id: `msg-u-${Date.now()}`, role: "user" as const, content, created_at: now };
      const assistantMsg = { id: `msg-a-${Date.now() + 1}`, role: "assistant" as const, content: answer, created_at: now };
      const convs = [...getDemoConversations(dataset)];
      const existingIdx = requestedConvId ? convs.findIndex((c) => c.id === requestedConvId) : -1;
      const convId = requestedConvId || `conv-demo-${Date.now()}`;

      if (existingIdx >= 0) {
        const current = convs[existingIdx];
        convs[existingIdx] = {
          ...current,
          preview: answer.slice(0, 120),
          updated_at: now,
          messages: [...current.messages, userMsg, assistantMsg],
        };
      } else {
        convs.unshift({
          id: convId,
          title: content.slice(0, 60) || "Trò chuyện Weavey Demo",
          preview: answer.slice(0, 120),
          created_at: now,
          updated_at: now,
          messages: [userMsg, assistantMsg],
        });
      }
      dataset.uiState = { ...dataset.uiState, demoChatConversations: convs };
      return {
        conversation_id: convId,
        answer,
        user_message: userMsg,
        assistant_message: assistantMsg,
        sources: [],
      };
    });
    return { handled: true, value: result };
  }

  return null;
}
