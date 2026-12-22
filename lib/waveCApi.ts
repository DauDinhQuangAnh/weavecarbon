import { api } from "@/lib/apiClient";

const fresh = { disableResponseCache: true } as const;

// ── OCR Document Intake ─────────────────────────────────────────────
export type IntakeDocumentType = "electricity_invoice" | "fuel_invoice" | "packing_list";

export interface OcrIntakeDraft {
  id: string;
  documentType: IntakeDocumentType;
  filename: string;
  mimeType: string;
  fileSha256: string;
  fileSizeBytes: number;
  extractedFields: Record<string, unknown>;
  confidenceScore: number;
  warnings: string[];
  status: "pending_review" | "promoted" | "discarded";
  reviewedByName: string | null;
  promotedTargetTable: string | null;
  promotedRecordId: string | null;
  promotedAt: string | null;
  createdAt: string;
}

export const intakeApi = {
  list: () => api.get<OcrIntakeDraft[]>("/ai-reports/workspace/intake", fresh),
  extract: (input: {
    documentType: IntakeDocumentType;
    filename: string;
    mimeType?: string;
    rawText?: string;
    contentBase64?: string;
    hints?: Record<string, unknown>;
  }) => api.post<OcrIntakeDraft>("/ai-reports/workspace/intake/extract", input),
  confirmPromote: (draftId: string, reviewedByName: string, fields: Record<string, unknown>) =>
    api.post<OcrIntakeDraft>(`/ai-reports/workspace/intake/${encodeURIComponent(draftId)}/confirm-promote`, {
      reviewedByName,
      fields,
    }),
  discard: (draftId: string) =>
    api.delete<OcrIntakeDraft>(`/ai-reports/workspace/intake/${encodeURIComponent(draftId)}`),
};

// ── Supplier Magic-Link Portal ──────────────────────────────────────
export interface SupplierPortalToken {
  id: string;
  supplierName: string;
  supplierEmail: string | null;
  materialSupplied: string | null;
  reportingPeriod: string;
  expiresAt: string;
  revokedAt: string | null;
  usedAt: string | null;
  createdAt: string;
  rawToken?: string;
  portalPath?: string;
}

export interface SupplierPortalSubmission {
  id: string;
  tokenId: string;
  supplierName: string;
  materialSupplied: string | null;
  reportingPeriod: string;
  submittedByName: string;
  submittedByEmail: string | null;
  emissionFactorKgCo2ePerKg: number | null;
  totalEmissionsTco2e: number | null;
  electricityKwh: number | null;
  recycledContentPct: number | null;
  methodologyNote: string | null;
  evidenceFilename: string | null;
  status: "pending_review" | "approved" | "rejected";
  qualityLevel: string;
  reviewedByName: string | null;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export const supplierPortalApi = {
  listTokens: () => api.get<SupplierPortalToken[]>("/ai-reports/workspace/supplier-portal/tokens", fresh),
  createToken: (input: {
    supplierName: string;
    supplierEmail?: string;
    materialSupplied?: string;
    reportingPeriod?: string;
    expiresInDays?: number;
  }) => api.post<SupplierPortalToken>("/ai-reports/workspace/supplier-portal/tokens", input),
  revokeToken: (tokenId: string) =>
    api.delete<SupplierPortalToken>(`/ai-reports/workspace/supplier-portal/tokens/${encodeURIComponent(tokenId)}`),
  listSubmissions: () =>
    api.get<SupplierPortalSubmission[]>("/ai-reports/workspace/supplier-portal/submissions", fresh),
  reviewSubmission: (
    submissionId: string,
    input: { decision: "approved" | "rejected"; reviewedByName: string; reviewNote?: string }
  ) =>
    api.post<SupplierPortalSubmission>(
      `/ai-reports/workspace/supplier-portal/submissions/${encodeURIComponent(submissionId)}/review`,
      input
    ),
  publicGet: (token: string) =>
    api.get<{ supplierName: string; materialSupplied: string | null; reportingPeriod: string; expiresAt: string }>(
      `/ai-reports/public/supplier-portal/${encodeURIComponent(token)}`,
      fresh
    ),
  publicSubmit: (
    token: string,
    input: {
      submittedByName: string;
      submittedByEmail?: string;
      emissionFactorKgCo2ePerKg?: number | string;
      totalEmissionsTco2e?: number | string;
      electricityKwh?: number | string;
      recycledContentPct?: number | string;
      methodologyNote?: string;
    }
  ) => api.post<SupplierPortalSubmission>(`/ai-reports/public/supplier-portal/${encodeURIComponent(token)}/submit`, input),
};

// ── Smart Excel / CSV Import ────────────────────────────────────────
export type SmartImportDomain =
  | "electricity_invoices"
  | "fuel_invoices"
  | "corporate_ghg_activity"
  | "suppliers"
  | "shipments";

export interface SmartImportJob {
  id: string;
  domain: SmartImportDomain;
  filename: string;
  status: "validated" | "committed" | "failed";
  totalRows: number;
  validRows: number;
  errorRows: number;
  committedCount: number;
  committedAt: string | null;
  createdAt: string;
  previewRows?: Array<{ rowNumber: number; data: Record<string, unknown> }>;
  rowErrors?: Array<{ rowNumber: number; raw: Record<string, unknown>; errors: string[] }>;
}

export const smartImportApi = {
  downloadTemplate: (domain: SmartImportDomain) =>
    api.get<Blob>(`/ai-reports/workspace/smart-import/template/${encodeURIComponent(domain)}`, {
      responseType: "blob",
      disableResponseCache: true,
    }),
  validate: (input: { domain: SmartImportDomain; filename: string; csvText?: string; rows?: Record<string, unknown>[] }) =>
    api.post<SmartImportJob>("/ai-reports/workspace/smart-import/validate", input),
  downloadErrorFile: (jobId: string) =>
    api.get<Blob>(`/ai-reports/workspace/smart-import/jobs/${encodeURIComponent(jobId)}/error-file`, {
      responseType: "blob",
      disableResponseCache: true,
    }),
  commit: (jobId: string, idempotencyKey: string) =>
    api.post<{ job: SmartImportJob; idempotentReplay: boolean }>(
      `/ai-reports/workspace/smart-import/jobs/${encodeURIComponent(jobId)}/commit`,
      { idempotencyKey }
    ),
  listJobs: () => api.get<SmartImportJob[]>("/ai-reports/workspace/smart-import/jobs", fresh),
};

// ── Wave D: What-If Carbon Simulator ────────────────────────────────
export interface WhatIfLevers {
  solarElectricitySharePct: number;
  recycledFiberSharePct: number;
  seaRailShiftPct: number;
  biomassBoilerShiftPct: number;
}

export interface WhatIfSimulationResult {
  isHypothetical: true;
  disclaimer: string;
  levers: WhatIfLevers;
  baseline: {
    scope1FuelTco2e: number;
    scope2ElectricityTco2e: number;
    scope12Tco2e: number;
    materialsTco2e: number;
    transportTco2e: number;
    totalTco2e: number;
    pcfKgPerUnit: number;
    quotaDeltaTco2e: number;
    mitigationTargetTco2e: number;
  };
  projected: {
    scope1FuelTco2e: number;
    scope2ElectricityTco2e: number;
    scope12Tco2e: number;
    materialsTco2e: number;
    transportTco2e: number;
    totalTco2e: number;
    reductionTco2e: number;
    reductionPct: number;
    pcfKgPerUnit: number;
    quotaDeltaTco2e: number;
    quotaStatus: "surplus" | "deficit";
    targetRemainingTco2e: number;
    targetAchieved: boolean;
    breakdown: {
      solarSavedTco2e: number;
      recycledFiberSavedTco2e: number;
      seaRailSavedTco2e: number;
      biomassSavedTco2e: number;
    };
  };
  saved?: { id: string; name: string; savedScenarioId: string | null; createdAt: string };
}

export const simulationsApi = {
  runWhatIf: (input: { name?: string; save?: boolean; levers: WhatIfLevers; baseline?: Record<string, number> }) =>
    api.post<WhatIfSimulationResult>("/ai-reports/workspace/simulations/what-if", input),
  list: () => api.get<Array<{ id: string; name: string; savedScenarioId: string | null; createdAt: string; projected: WhatIfSimulationResult["projected"] }>>("/ai-reports/workspace/simulations", fresh),
  saveAsScenario: (simId: string, initiativeId: string) =>
    api.post<{ scenarioReference: string }>(`/ai-reports/workspace/simulations/${encodeURIComponent(simId)}/save-as-scenario`, { initiativeId }),
};
