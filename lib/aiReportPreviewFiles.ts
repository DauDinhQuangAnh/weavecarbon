import { aiReportsApi, type AiReportFileKind } from "@/lib/aiReportsApi";

/**
 * Tệp PDF/XLSX của báo cáo AI dùng cho xem trước. Mỗi tệp chỉ tải từ máy chủ một lần (theo id + loại);
 * nút tải trong màn xem trước lưu đúng blob đã xem, nên "xem gì tải nấy".
 */
const cache = new Map<string, Promise<Blob>>();

export function loadPreviewFile(id: string, kind: AiReportFileKind): Promise<Blob> {
  const key = `${id}:${kind}`;
  let pending = cache.get(key);
  if (!pending) {
    pending = aiReportsApi.download(id, kind);
    cache.set(key, pending);
    // Lỗi mạng không bị lưu lại: lần sau thử lại từ đầu.
    pending.catch(() => cache.delete(key));
  }
  return pending;
}

export function clearPreviewCache() {
  cache.clear();
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
