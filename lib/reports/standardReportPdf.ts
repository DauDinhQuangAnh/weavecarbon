/**
 * "Báo cáo Chuẩn" / product passport PDF, built as a vector document from the
 * report payload (replaces the html2canvas screenshot approach — crisp, selectable,
 * small, and Vietnamese renders correctly via the embedded font).
 */
import type { jsPDF } from "jspdf";
import type { ReportPayloadV2 } from "@/lib/weave-v2/reportBuilder";
import {
  PDF,
  newPdf,
  loadPdfFonts,
  header,
  section,
  kpiRow,
  table,
  percentBars,
  paragraph,
  footers,
  type PdfColumn,
  type FontPair,
} from "./pdfTheme";

const num = (v: unknown, d = 3): string => {
  const x = Number(v);
  return Number.isFinite(x) ? x.toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d }) : "—";
};
const str = (v: unknown): string => (v == null ? "" : String(v));
const cbamScreeningLabel = (status: ReportPayloadV2["cbamApplicability"]): string => {
  if (status === "REVIEW_ANNEX_I_MATCH") return "Cần review";
  if (status === "CBAM_CODE_MISSING") return "Thiếu mã CN";
  return "Không thuộc phạm vi";
};

/** Draw the standard report into an existing (font-registered) jsPDF document. */
export function buildStandardReportPdf(doc: jsPDF, payload: ReportPayloadV2): void {
  const sku = payload.sku;
  let y = header(
    doc,
    `Báo cáo dữ liệu sản phẩm — ${str(sku.name)}`,
    `SKU ${str(sku.sku)} · Mã CN ${str(sku.cnCode)} · ${str(payload.facility.name)}`,
    new Date(payload.generatedAt).toLocaleDateString("vi-VN"),
  );

  y = kpiRow(doc, y, [
    { label: "PCF / sản phẩm", value: num(payload.totals.pcfKgPerUnit, 2), unit: "kg CO₂e" },
    { label: "Tối ưu (tiềm năng)", value: num(payload.totals.optimalKgPerUnit, 2), unit: "kg CO₂e" },
    { label: "Sàng lọc CBAM", value: cbamScreeningLabel(payload.cbamApplicability), unit: "sơ bộ" },
    { label: "Cả lô hàng", value: num(payload.totals.batchTonnes, 3), unit: "tCO₂e" },
  ]);

  // ── Bóc tách PCF nội bộ ───────────────────────────────────────────────────
  y = section(doc, y, "Bóc tách PCF nội bộ theo giai đoạn");
  const bcols: PdfColumn<ReportPayloadV2["breakdownRows"][number]>[] = [
    { header: "Giai đoạn", width: 24, value: (r) => str(r.stage) },
    { header: "Hoạt động", width: 36, value: (r) => str(r.activity) },
    { header: "Lượng", width: 25, align: "right", value: (r) => `${num(r.amount, 2)} ${str(r.unit)}` },
    { header: "Nguồn", width: 33, value: (r) => str(r.source) },
    { header: "kg CO₂e", width: 20, align: "right", value: (r) => num(r.kgCo2e, 3), color: (r) => (r.isDefault ? PDF.red : PDF.ink) },
    { header: "Công thức", width: 44, value: (r) => str(r.formula) },
  ];
  y = table(doc, y, bcols, payload.breakdownRows, {
    footRow: ["Tổng PCF", "", "", "", `${num(payload.totals.pcfKgPerUnit, 3)}`, ""],
    emptyText: "Chưa có dữ liệu bóc tách.",
    fontSize: 7.5,
  });

  // ── Cơ cấu phát thải ──────────────────────────────────────────────────────
  y = section(doc, y, "Cơ cấu phát thải theo nhóm");
  y = percentBars(
    doc,
    y,
    payload.pieData.map((p) => ({ label: str(p.name), value: Number(p.value) || 0, color: str(p.color) })),
  );

  // ── ESG / GHG inventory (TT 38/2023/TT-BCT) ──────────────────────────────
  y = section(doc, y, "Phát thải theo Scope — Kiểm kê KNK (TT 38/2023/TT-BCT)");
  const ecols: PdfColumn<Record<string, string | number>>[] = [
    { header: "Phạm vi", width: 40, value: (r) => str(r.scope) },
    { header: "tCO₂e", width: 40, align: "right", value: (r) => num(r.tCO2e, 4) },
    { header: "Nguồn", width: 102, value: (r) => str(r.source) },
  ];
  y = table(doc, y, ecols, payload.esgRows, { emptyText: "Chưa có dữ liệu ESG." });

  // ── Sàng lọc phạm vi CBAM ─────────────────────────────────────────────────
  y = section(doc, y, "Sàng lọc phạm vi CBAM (nội bộ)");
  const ccols: PdfColumn<Record<string, string | number>>[] = [
    { header: "Trường", width: 70, value: (r) => str(r.field) },
    { header: "Giá trị", width: 70, align: "right", value: (r) => (typeof r.value === "number" ? num(r.value, 4) : str(r.value)) },
    { header: "Đơn vị", width: 42, value: (r) => str(r.unit) },
  ];
  y = table(doc, y, ccols, payload.cbamRows, { emptyText: "Chưa có dữ liệu CBAM." });

  // ── Chứng từ (Evidence) ───────────────────────────────────────────────────
  y = section(doc, y, "Chứng từ truy vết (Evidence)");
  const vcols: PdfColumn<ReportPayloadV2["evidence"][number]>[] = [
    { header: "Loại", width: 34, value: (r) => str(r.kind) },
    { header: "Tên tài liệu", width: 60, value: (r) => str(r.fileName) },
    { header: "Mã tra cứu", width: 40, value: (r) => str(r.lookupCode) },
    { header: "SHA-256", width: 48, value: (r) => str(r.sha256).slice(0, 24) + (str(r.sha256).length > 24 ? "…" : "") },
  ];
  y = table(doc, y, vcols, payload.evidence, { emptyText: "Chưa có chứng từ đính kèm.", fontSize: 7.5 });

  // ── Disclaimer ────────────────────────────────────────────────────────────
  y = section(doc, y, "Tuyên bố miễn trừ trách nhiệm");
  paragraph(
    doc,
    y,
    "Báo cáo dữ liệu nội bộ tạo tự động từ dữ liệu người dùng; không phải chứng nhận, kết luận phù hợp ISO, hồ sơ CBAM đã nộp hoặc đảm bảo độc lập. " +
      "Kết quả sàng lọc mã CN chỉ là chỉ báo sơ bộ và phải được customs/legal review trước khi sử dụng. " +
      "Đây là PCF bán phần (cradle-to-gate + gate-to-market), loại trừ giai đoạn sử dụng (B) và cuối vòng đời (C); không đại diện toàn bộ vòng đời sản phẩm. " +
      "GHG được báo cáo tách biệt theo ISO 14067 (6.4.9): carbon sinh học (GWP-biogenic) báo cáo riêng, không trừ vào tổng phát thải hoá thạch; GWP-luluc chưa được mô hình hoá. " +
      `Nguồn hệ số: ${payload.sources.join(" · ")}.`,
  );

  footers(doc, "Nguồn tham chiếu: ISO 14067:2018 · GHG Protocol · DEFRA 2024 · Ecoinvent v3.10 · Chưa xác minh độc lập");
}

/** Browser: fetch fonts, build, and trigger the download. */
export async function downloadStandardReportPdf(payload: ReportPayloadV2): Promise<void> {
  const fonts = await loadPdfFonts();
  const doc = await newPdf(fonts);
  buildStandardReportPdf(doc, payload);
  doc.save(`WeaveCarbon_BaoCaoNoiBo_${str(payload.sku.sku)}.pdf`);
}

/** Test/Node helper: build with explicitly-provided font bytes and return the document. */
export async function buildStandardReportPdfWithFonts(payload: ReportPayloadV2, fonts: FontPair): Promise<jsPDF> {
  const doc = await newPdf(fonts);
  buildStandardReportPdf(doc, payload);
  return doc;
}
