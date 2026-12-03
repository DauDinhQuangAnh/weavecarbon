import {
  api,
  apiRequest,
  authTokenStore,
  ensureAccessToken,
  isApiError
} from "@/lib/apiClient";
import type {
  CarbonDataItem,
  MarketCode,
} from "@/types/domain/export";
import {
  asArray,
  asCount,
  asString,
  isObject,
  normalizeComplianceReportResult,
  normalizeMarketsPayload,
  normalizeRecommendationAction,
  type ComplianceDocumentImportError,
  type ComplianceDocumentImportResult,
} from "./exportCompliance/normalizers";
import {
  fetchWithOptionalAuth,
  inferFilenameFromUrl,
  isDemoRuntime,
  resolvePdfBlobFromResponse,
} from "./exportCompliance/pdfBlobHelpers";

export type { ComplianceDocumentImportError, ComplianceDocumentImportResult };

const EXPORT_MARKETS_ENDPOINT = "/export/markets";

type ScopeKey = CarbonDataItem["scope"];

interface UpsertProductInput {
  marketCode: MarketCode;
  operation?: "add" | "edit";
  productId?: string;
  productName: string;
  hsCode: string;
  productionSite: string;
  exportVolume: number;
  unit: string;
}

interface UpsertCarbonInput {
  marketCode: MarketCode;
  scope: ScopeKey;
  value: number;
  unit: string;
  methodology: string;
  dataSource: string;
  reportingPeriod: string;
}


const withEncodedMarketPath = (marketCode: MarketCode) =>
  `${EXPORT_MARKETS_ENDPOINT}/${encodeURIComponent(marketCode)}`;

export const fetchComplianceMarkets = async () => {
  const payload = await api.get<unknown>(EXPORT_MARKETS_ENDPOINT);
  return normalizeMarketsPayload(payload);
};

export const runComplianceRecommendationAction = async (
  marketCode: MarketCode,
  recommendationId: string,
  action: string
) => {
  const normalizedAction = normalizeRecommendationAction(action);
  await api.post<unknown>(
    `${withEncodedMarketPath(marketCode)}/recommendations/${encodeURIComponent(recommendationId)}/actions`,
    { action: normalizedAction }
  );
};

export const upsertComplianceProduct = async (input: UpsertProductInput) => {
  const payload = {
    product_id: input.productId,
    product_name: input.productName,
    hs_code: input.hsCode,
    production_site: input.productionSite,
    export_volume: input.exportVolume,
    unit: input.unit
  };

  if (input.operation === "edit" && input.productId) {
    await api.patch<unknown>(
      `${withEncodedMarketPath(input.marketCode)}/products/${encodeURIComponent(input.productId)}`,
      payload
    );
    return;
  }

  await api.post<unknown>(`${withEncodedMarketPath(input.marketCode)}/products`, payload);
};

export const removeComplianceProduct = async (
  marketCode: MarketCode,
  productId: string
) => {
  await api.delete<unknown>(
    `${withEncodedMarketPath(marketCode)}/products/${encodeURIComponent(productId)}`
  );
};

export const upsertComplianceCarbonData = async (input: UpsertCarbonInput) => {
  await api.patch<unknown>(
    `${withEncodedMarketPath(input.marketCode)}/carbon-data/${encodeURIComponent(input.scope)}`,
    {
      value: input.value,
      unit: input.unit,
      methodology: input.methodology,
      data_source: input.dataSource,
      reporting_period: input.reportingPeriod
    }
  );
};

export const uploadComplianceDocument = async (
  marketCode: MarketCode,
  documentId: string,
  file: File,
  meta: { documentName?: string | null; documentCode?: string | null } = {}
) => {
  const body = new FormData();
  body.append("file", file);
  // LOI-038: gửi kèm tên/mã loại tài liệu để backend không lấy id tạm ("fallback-eu-4") làm tên.
  if (meta.documentName && meta.documentName.trim()) body.append("document_name", meta.documentName.trim());
  if (meta.documentCode && meta.documentCode.trim()) body.append("document_code", meta.documentCode.trim());

  await apiRequest<unknown>(
    `${withEncodedMarketPath(marketCode)}/documents/${encodeURIComponent(documentId)}/upload`,
    {
      method: "POST",
      body
    }
  );
};

export const importComplianceDocumentMappings = async (
  marketCode: MarketCode,
  rows: Record<string, unknown>[]
): Promise<ComplianceDocumentImportResult> => {
  const payload = await api.post<unknown>(
    `${withEncodedMarketPath(marketCode)}/documents/import`,
    { rows }
  );

  if (!isObject(payload)) {
    return {
      imported: 0,
      failed: 0,
      errors: []
    };
  }

  const errors = asArray(payload.errors)
    .filter(isObject)
    .map((error, index) => ({
      row: asCount(error.row, index + 1),
      code: asString(error.code, "IMPORT_ERROR"),
      message: asString(error.message, "Failed to import row")
    }));

  return {
    imported: asCount(payload.imported, 0),
    failed: asCount(payload.failed, errors.length),
    errors
  };
};

const fetchDocumentBlob = async (
  marketCode: MarketCode,
  documentId: string,
  preferredDownloadUrl?: string
): Promise<{ blob: Blob; filename: string }> => {
  const accessToken = (await ensureAccessToken()) || authTokenStore.getAccessToken();
  const fallbackFilename = `compliance-document-${documentId}.pdf`;
  const demoRuntime = isDemoRuntime();
  const demoMissingDocumentMessage =
    "Demo document file is unavailable. Please upload the PDF in demo mode and try again.";
  const preferredUrl = typeof preferredDownloadUrl === "string" ? preferredDownloadUrl.trim() : "";

  if (preferredUrl) {
    try {
      const preferredResponse = await fetchWithOptionalAuth(preferredUrl, accessToken);
      return resolvePdfBlobFromResponse(
        preferredResponse,
        inferFilenameFromUrl(preferredUrl, fallbackFilename),
        accessToken,
        true
      );
    } catch (preferredDownloadError) {
      if (demoRuntime) {
        throw new Error(demoMissingDocumentMessage);
      }
      console.warn("Preferred compliance document URL failed, fallback to download endpoint:", preferredDownloadError);
    }
  }

  if (demoRuntime) {
    throw new Error(demoMissingDocumentMessage);
  }

  const path = `${withEncodedMarketPath(marketCode)}/documents/${encodeURIComponent(documentId)}/download`;

  const response = await api.raw(path, {
    timeoutMs: 30_000
  });

  return resolvePdfBlobFromResponse(
    response,
    fallbackFilename,
    accessToken,
    true
  );
};

export const downloadComplianceDocument = async (
  marketCode: MarketCode,
  documentId: string,
  preferredDownloadUrl?: string
) => {
  const { blob, filename } = await fetchDocumentBlob(marketCode, documentId, preferredDownloadUrl);
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(href);
};

export const openComplianceDocumentInNewTab = async (
  marketCode: MarketCode,
  documentId: string,
  preferredDownloadUrl?: string
) => {
  const { blob } = await fetchDocumentBlob(marketCode, documentId, preferredDownloadUrl);
  const href = URL.createObjectURL(blob);
  window.open(href, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(href), 60000);
};

export const getComplianceDocumentObjectUrl = async (
  marketCode: MarketCode,
  documentId: string,
  preferredDownloadUrl?: string
) => {
  const { blob } = await fetchDocumentBlob(marketCode, documentId, preferredDownloadUrl);
  return URL.createObjectURL(blob);
};

export const removeComplianceDocument = async (
  marketCode: MarketCode,
  documentId: string
) => {
  await api.delete<unknown>(
    `${withEncodedMarketPath(marketCode)}/documents/${encodeURIComponent(documentId)}`
  );
};

export const approveComplianceDocument = async (
  marketCode: MarketCode,
  documentId: string
) => {
  await api.post<unknown>(
    `${withEncodedMarketPath(marketCode)}/documents/${encodeURIComponent(documentId)}/approve`,
    {}
  );
};

export const createComplianceMarketReport = async (
  marketCode: MarketCode,
  format: "csv" | "xlsx" | "pdf" = "xlsx"
) => {
  try {
    const payload = await api.post<unknown>(`${withEncodedMarketPath(marketCode)}/reports`, {
      file_format: format
    });
    return normalizeComplianceReportResult(payload, marketCode);
  } catch (error) {
    if (!isApiError(error) || ![404, 405, 501].includes(error.status)) {
      throw error;
    }

    const payload = await api.post<unknown>("/reports", {
      title: `${marketCode} Compliance Report ${new Date().getFullYear()}`,
      report_type: "compliance",
      file_format: format,
      target_market: marketCode
    });
    return normalizeComplianceReportResult(payload, marketCode);
  }
};
