import { resolveApiUrl } from "@/lib/apiClient";
import { fetchWithPolicy } from "@/lib/http/requestPolicy";
import { isDemoPath } from "@/lib/demo/routes";
import { asString, isObject } from "./normalizers";

export const parseErrorResponse = async (response: Response) => {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      const payload = (await response.json()) as unknown;
      if (typeof payload === "string" && payload.trim().length > 0) {
        return payload;
      }
      if (isObject(payload)) {
        if (typeof payload.message === "string" && payload.message.trim().length > 0) {
          return payload.message;
        }
        if (typeof payload.error === "string" && payload.error.trim().length > 0) {
          return payload.error;
        }
        if (isObject(payload.error) && typeof payload.error.message === "string") {
          return payload.error.message;
        }
      }
    } catch {
      return "Request failed.";
    }
  }

  try {
    const text = await response.text();
    return text.trim().length > 0 ? text : "Request failed.";
  } catch {
    return "Request failed.";
  }
};

const parseFilenameFromDisposition = (disposition: string | null, fallback: string) => {
  if (!disposition) return fallback;
  const match = disposition.match(
    /filename\*=UTF-8''([^;]+)|filename=\"?([^\";]+)\"?/i
  );
  const raw = match?.[1] || match?.[2];
  if (!raw) return fallback;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
};

const DOWNLOAD_URL_CANDIDATE_KEYS = [
  "download_url",
  "downloadUrl",
  "file_url",
  "fileUrl",
  "document_url",
  "documentUrl",
  "signed_url",
  "signedUrl",
  "presigned_url",
  "presignedUrl",
  "url",
  "path",
  "file_path",
  "filePath"
] as const;

const isPdfContentType = (contentType: string) =>
  contentType.toLowerCase().includes("application/pdf");

const ensurePdfBlobType = (blob: Blob) =>
  blob.type === "application/pdf" ? blob : new Blob([blob], { type: "application/pdf" });

const hasPdfSignature = async (blob: Blob) => {
  try {
    const signature = await blob.slice(0, 5).text();
    return signature === "%PDF-";
  } catch {
    return false;
  }
};

export const inferFilenameFromUrl = (url: string, fallback: string) => {
  try {
    const parsed = new URL(url, resolveApiUrl("/"));
    const rawName = decodeURIComponent(parsed.pathname.split("/").pop() || "").trim();
    return rawName || fallback;
  } catch {
    return fallback;
  }
};

export const toAbsoluteDownloadUrl = (value: string) => {
  const normalized = value.trim();
  if (!normalized) return "";

  if (
    /^https?:\/\//i.test(normalized) ||
    normalized.startsWith("data:") ||
    normalized.startsWith("blob:")
  ) {
    return normalized;
  }

  if (normalized.startsWith("/demo-assets/")) {
    return normalized;
  }

  if (normalized.startsWith("/")) {
    return resolveApiUrl(normalized);
  }

  if (normalized.startsWith("api/")) {
    return resolveApiUrl(`/${normalized}`);
  }

  if (normalized.includes("/")) {
    return resolveApiUrl(`/${normalized.replace(/^\/+/, "")}`);
  }

  return "";
};

const extractDownloadUrlFromPayload = (payload: unknown, depth = 0): string | null => {
  if (depth > 4) return null;

  if (typeof payload === "string") {
    const resolved = toAbsoluteDownloadUrl(payload);
    return resolved || null;
  }

  if (Array.isArray(payload)) {
    for (const item of payload) {
      const nested = extractDownloadUrlFromPayload(item, depth + 1);
      if (nested) return nested;
    }
    return null;
  }

  if (!isObject(payload)) return null;

  for (const key of DOWNLOAD_URL_CANDIDATE_KEYS) {
    const rawValue = payload[key];
    const resolved = toAbsoluteDownloadUrl(asString(rawValue, ""));
    if (resolved) return resolved;
  }

  const nestedKeyCandidates = ["data", "result", "document", "file", "payload"] as const;
  for (const key of nestedKeyCandidates) {
    if (!(key in payload)) continue;
    const nested = extractDownloadUrlFromPayload(payload[key], depth + 1);
    if (nested) return nested;
  }

  for (const value of Object.values(payload)) {
    const nested = extractDownloadUrlFromPayload(value, depth + 1);
    if (nested) return nested;
  }

  return null;
};

const shouldTryParseBodyAsDownloadPointer = (contentType: string, size: number) =>
  contentType.includes("application/json") ||
  contentType.startsWith("text/") ||
  size <= 4096;

const isSameOriginAsApi = (url: string) => {
  try {
    // resolveApiUrl có thể trả đường dẫn tương đối ("/api/") → cần gốc trang để tạo URL.
    const pageBase = typeof window !== "undefined" ? window.location.origin : "http://localhost";
    const apiUrl = new URL(resolveApiUrl("/"), pageBase);
    const target = new URL(url, apiUrl);
    if (apiUrl.origin === target.origin) return true;
    // LOI-037: link tải về do backend trả có thể là URL tuyệt đối theo tên miền trang web
    // (https://weavecarbon.com/api/...) trong khi API được gọi qua origin khác; vẫn là API của mình.
    const pageOrigin = typeof window !== "undefined" ? window.location.origin : null;
    return Boolean(pageOrigin && target.origin === pageOrigin && target.pathname.startsWith("/api/"));
  } catch {
    return false;
  }
};

export const isDemoRuntime = () =>
  typeof window !== "undefined" && isDemoPath(window.location.pathname);

export const fetchWithOptionalAuth = async (url: string, accessToken: string | null) => {
  const sameOrigin = isSameOriginAsApi(url);
  return fetchWithPolicy(url, {
    method: "GET",
    credentials: sameOrigin ? "include" : "omit",
    headers:
      sameOrigin && accessToken
        ? {
            Authorization: `Bearer ${accessToken}`
          }
        : undefined
  }, {
    retries: 1,
    timeoutMs: 30_000
  });
};

export const normalizePdfFilename = (filename: string) => {
  const trimmed = filename.trim();
  if (!trimmed) return "compliance-document.pdf";
  return trimmed.toLowerCase().endsWith(".pdf") ? trimmed : `${trimmed}.pdf`;
};

export const resolvePdfBlobFromResponse = async (
  response: Response,
  fallbackFilename: string,
  accessToken: string | null,
  allowPointerResolution = true
): Promise<{ blob: Blob; filename: string }> => {
  if (!response.ok) {
    throw new Error(await parseErrorResponse(response));
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const filename = parseFilenameFromDisposition(
    response.headers.get("content-disposition"),
    fallbackFilename
  );
  const blob = await response.blob();

  if (blob.size <= 0) {
    throw new Error("Downloaded file is empty.");
  }

  const pdfFromHeader = isPdfContentType(contentType) || isPdfContentType(blob.type || "");
  const pdfFromSignature = await hasPdfSignature(blob);
  if (pdfFromHeader || pdfFromSignature) {
    return {
      blob: ensurePdfBlobType(blob),
      filename: normalizePdfFilename(filename)
    };
  }

  if (allowPointerResolution && shouldTryParseBodyAsDownloadPointer(contentType, blob.size)) {
    const payloadText = (await blob.text()).trim();
    if (payloadText) {
      if (payloadText.toLowerCase().includes("weavecarbon dev placeholder document")) {
        throw new Error("Document file is not available yet. Please upload the actual PDF again.");
      }

      let pointerPayload: unknown = payloadText;
      try {
        pointerPayload = JSON.parse(payloadText) as unknown;
      } catch {
        pointerPayload = payloadText;
      }

      const downloadUrl = extractDownloadUrlFromPayload(pointerPayload);
      if (downloadUrl) {
        const pointedResponse = await fetchWithOptionalAuth(downloadUrl, accessToken);
        return resolvePdfBlobFromResponse(
          pointedResponse,
          inferFilenameFromUrl(downloadUrl, fallbackFilename),
          accessToken,
          false
        );
      }
    }
  }

  throw new Error("Document content is not a valid PDF.");
};

