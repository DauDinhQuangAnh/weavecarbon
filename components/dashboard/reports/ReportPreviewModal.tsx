"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  FileSpreadsheet,
  Printer,
  X,
  Package,
  PlusCircle,
  Loader2,
  ArrowRight
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { REPORT_TABS_V2, WEAVE_V2_COLORS } from "@/lib/weave-v2/reportTemplate";
import { downloadReportCsvV2, downloadReportPdfV2, downloadReportXlsxV2 } from "@/lib/weave-v2/reportExporters";
import { fetchAllProducts, type ProductRecord } from "@/lib/productsApi";
import { isDemoPath, useAppRoutes } from "@/lib/demo/routes";
import { buildReportPayloadFromProductWithEvidenceV2 } from "@/lib/weave-v2/productReportAdapter";
import { saveReportSnapshotV2 } from "@/lib/weave-v2/reportsV2Api";
import { listProductEvidenceV2, type EvidenceDocumentV2 } from "@/lib/weave-v2/evidenceV2Api";
import { toast } from "sonner";

interface ReportPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const formatNumber = (value: number, digits = 3) =>
  new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);

const formatCbamScreeningVi = (status: string | null | undefined) => {
  if (status === "REVIEW_ANNEX_I_MATCH") return "Cần rà soát Annex I";
  if (status === "CBAM_CODE_MISSING") return "Thiếu mã HS/CN";
  return "Không thuộc phạm vi CBAM";
};

const DonutChart: React.FC<{ data: Array<{ name: string; value: number; color: string }> }> = ({ data }) => {
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0) || 1;
  const segments = data.map((item) => (Math.max(0, item.value) / total) * 100);

  return (
    <svg viewBox="0 0 160 160" className="h-48 w-48" aria-hidden="true">
      <circle cx="80" cy="80" r="52" fill="none" stroke="#e5eee9" strokeWidth="34" />
      {data.map((item, index) => {
        const segment = segments[index];
        const strokeDashoffset = -segments.slice(0, index).reduce((sum, current) => sum + current, 0);
        return (
          <circle
            key={item.name}
            cx="80"
            cy="80"
            r="52"
            fill="none"
            stroke={item.color}
            strokeWidth="34"
            pathLength="100"
            strokeDasharray={`${segment} ${100 - segment}`}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 80 80)"
          />
        );
      })}
      <circle cx="80" cy="80" r="34" fill="#ffffff" />
    </svg>
  );
};

const ReportPreviewModal: React.FC<ReportPreviewModalProps> = ({ open, onOpenChange }) => {
  const router = useRouter();
  const pathname = usePathname();
  const appRoutes = useAppRoutes();
  const isDemoRuntime = isDemoPath(pathname);

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productEvidence, setProductEvidence] = useState<Record<string, EvidenceDocumentV2[]>>({});
  const [selectedSku, setSelectedSku] = useState("");
  const [activeTab, setActiveTab] = useState<(typeof REPORT_TABS_V2)[number]["key"]>("overview");
  const printableRef = useRef<HTMLDivElement | null>(null);

  const selectedProduct = useMemo(
    () => products.find((item) => item.id === selectedSku || item.productCode === selectedSku) || products[0],
    [products, selectedSku]
  );
  const payload = useMemo(
    () => selectedProduct
      ? buildReportPayloadFromProductWithEvidenceV2(selectedProduct, productEvidence[selectedProduct.id] || [])
      : null,
    [productEvidence, selectedProduct]
  ) as ReturnType<typeof buildReportPayloadFromProductWithEvidenceV2>;
  const skuOptions = useMemo(
    () => products.map((item) => ({
            key: item.id,
            value: item.id,
            label: `${item.productCode} - ${item.productName}`
          })),
    [products]
  );

  const gapRow = payload?.breakdownRows.find((row) => row.isDefault);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingProducts(true);
    void (async () => {
      try {
        const items = await fetchAllProducts({ sort_by: "updated_at", sort_order: "desc" });
        if (cancelled) return;
        setProducts(items);
        if (items.length > 0) {
          setSelectedSku((current) =>
            items.some((item) => item.id === current || item.productCode === current)
              ? current
              : items[0].id
          );
        }
      } catch {
        if (!cancelled) {
          setProducts([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingProducts(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !selectedProduct || productEvidence[selectedProduct.id]) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await listProductEvidenceV2(selectedProduct.id);
        if (!cancelled) {
          setProductEvidence((current) => ({ ...current, [selectedProduct.id]: response.items || [] }));
        }
      } catch {
        if (!cancelled) {
          setProductEvidence((current) => ({ ...current, [selectedProduct.id]: [] }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, productEvidence, selectedProduct]);

  const getPersistedPayload = async () => {
    if (!payload) throw new Error("No report payload is available.");
    if (isDemoRuntime) return payload;
    const snapshot = await saveReportSnapshotV2(payload);
    return snapshot.payload;
  };

  const exportInternalReport = async (
    exporter: (persistedPayload: typeof payload) => void | Promise<void>
  ) => {
    try {
      await exporter(await getPersistedPayload());
    } catch (error) {
      toast.error(
        error instanceof Error && error.message.trim()
          ? `Unable to prepare the internal report snapshot: ${error.message}`
          : "Unable to prepare the internal report snapshot."
      );
    }
  };

  const isRealAccountEmpty = !loadingProducts && !payload;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-h-[92vh] max-w-[1180px] overflow-y-auto border-slate-200 bg-[#F8FBF9] p-0">
        <DialogHeader className="sticky top-0 z-10 border-b border-slate-200 bg-[#F8FBF9] px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <FileSpreadsheet className="h-5 w-5 text-emerald-800" />
                Xem trước báo cáo - WEAVE_CARBON_TEMPLATE_v2.0
              </DialogTitle>
              <p className="mt-1 text-sm text-slate-600">
                Bản xem trước nội bộ: Tổng quan, Nhập liệu, PCF tham chiếu ISO 14067, kiểm kê KNK và kiểm tra phạm vi CBAM.
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {payload && !loadingProducts && (
            <>
              <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">SKU:</span>
                  <Select value={selectedSku || selectedProduct?.id || ""} onValueChange={setSelectedSku}>
                    <SelectTrigger className="h-11 w-[310px] rounded-xl border-emerald-700 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {skuOptions.map((item) => (
                        <SelectItem key={item.key} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => void exportInternalReport(downloadReportCsvV2)}
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Tải CSV
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => void exportInternalReport(downloadReportXlsxV2)}
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Tải Excel (5 sheet + công thức)
                  </Button>
                  <Button
                    className="gap-2 bg-emerald-800 hover:bg-emerald-900"
                    onClick={() => void exportInternalReport(downloadReportPdfV2)}
                  >
                    <Printer className="h-4 w-4" />
                    Tải PDF (đầy đủ màu & biểu đồ)
                  </Button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2 rounded-xl bg-[#E8F0EC] p-1">
                {REPORT_TABS_V2.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`rounded-lg px-3 py-2 text-sm transition ${
                      activeTab === tab.key
                        ? "bg-white font-semibold text-slate-950 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                    onClick={() => setActiveTab(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </DialogHeader>

        <div className="p-6">
          {loadingProducts ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
              <p className="mt-3 text-sm text-slate-600">Đang tải danh sách sản phẩm...</p>
            </div>
          ) : isRealAccountEmpty ? (
            <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-200 bg-white p-10 text-center shadow-sm">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-800">
                <Package className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                Tài khoản chưa có sản phẩm nào
              </h3>
              <p className="mt-2 max-w-md text-sm text-slate-600">
                Bạn chưa tạo sản phẩm hoặc chưa hoàn tất tính toán phát thải (PCF). Vui lòng thêm sản phẩm và nguyên phụ liệu tại mục <strong>Sản phẩm</strong> để tạo báo cáo nội bộ.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button
                  className="gap-2 bg-emerald-800 hover:bg-emerald-900"
                  onClick={() => {
                    onOpenChange(false);
                    router.push(appRoutes.toAppPath("/products"));
                  }}
                >
                  <PlusCircle className="h-4 w-4" />
                  Đến trang tạo sản phẩm
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <div ref={printableRef} className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="rounded-xl px-4 py-3 text-white" style={{ backgroundColor: WEAVE_V2_COLORS.primary }}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">WEAVE CARBON v2.0 - DỮ LIỆU DẤU CHÂN CARBON & ESG NỘI BỘ</h2>
                    <p className="text-xs text-white/85">SECTOR: DỆT MAY - HÀNG MAY MẶC VIỆT NAM</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className="border-white/40 bg-emerald-700 text-white">INTERNAL REVIEW</Badge>
                    <Badge className="border-white/40 bg-sky-700 text-white">SHA-256 RECORDED</Badge>
                  </div>
                </div>
              </div>

              {activeTab === "overview" && (
                <div className="mt-5 space-y-4">
                  <p className="text-xs text-slate-600">Data sources: {payload.sources.join(", ")}</p>
                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="flex flex-col justify-between rounded-xl p-4 text-white" style={{ backgroundColor: WEAVE_V2_COLORS.secondary }}>
                      <p className="text-sm font-semibold">1. Tổng dấu chân carbon sản phẩm</p>
                      <div className="mt-3">
                        <p className="text-3xl font-bold tabular-nums">{formatNumber(payload.totals.pcfKgPerUnit)}</p>
                        <p className="mt-1 text-xs text-white/90">kg CO2e/đơn vị</p>
                      </div>
                    </div>
                    <div className="flex flex-col justify-between rounded-xl bg-emerald-700 p-4 text-white">
                      <p className="text-sm font-semibold">2. Mức phát thải tối ưu có thể đạt</p>
                      <div className="mt-3">
                        <p className="text-3xl font-bold tabular-nums">{formatNumber(payload.totals.optimalKgPerUnit)}</p>
                        <p className="mt-1 text-xs text-white/90">kg CO2e/đơn vị</p>
                      </div>
                    </div>
                    <div className="flex flex-col justify-between rounded-xl p-4 text-white" style={{ backgroundColor: WEAVE_V2_COLORS.red }}>
                      <p className="text-sm font-semibold">3. Kiểm tra phạm vi CBAM</p>
                      <div className="mt-3">
                        <p className="text-xl font-bold leading-snug">{formatCbamScreeningVi(payload.cbamApplicability)}</p>
                        <p className="mt-1 text-xs text-white/90">Sàng lọc sơ bộ · không phải nghĩa vụ thanh toán</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <h3 className="mb-3 text-sm font-bold text-slate-900">BẢNG PHÂN RÃ PCF (MÃ SKU: {payload.sku.sku})</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-slate-600">
                            <th className="px-3 py-2.5 font-semibold">Giai đoạn</th>
                            <th className="px-3 py-2.5 font-semibold">Hoạt động</th>
                            <th className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">Khối lượng</th>
                            <th className="px-3 py-2.5 font-semibold">Nguồn hệ số EF</th>
                            <th className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">kg CO2e</th>
                          </tr>
                        </thead>
                        <tbody>
                          {payload.breakdownRows.map((row) => (
                            <tr
                              key={`${row.stage}-${row.activity}`}
                              className={row.isDefault ? "border-b bg-red-50 text-red-800" : "border-b border-slate-100"}
                            >
                              <td className="px-3 py-2.5 font-medium text-slate-900">{row.stage}</td>
                              <td className="px-3 py-2.5 text-slate-700">{row.activity}</td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700">
                                {row.amount} {row.unit}
                              </td>
                              <td className="px-3 py-2.5 text-slate-600">{row.source}</td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                                {formatNumber(row.kgCo2e)}
                              </td>
                            </tr>
                          ))}
                          <tr className="bg-emerald-50/90 font-bold text-emerald-950">
                            <td colSpan={4} className="px-3 py-2.5">
                              Tổng PCF / đơn vị
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
                              {formatNumber(payload.totals.pcfKgPerUnit)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-4">
                      <h3 className="mb-3 text-sm font-bold text-slate-900">CẤU TRÚC PHÁT THẢI</h3>
                      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-around">
                        <div className="grid h-44 w-44 shrink-0 place-items-center">
                          <DonutChart data={payload.pieData} />
                        </div>
                        <div className="w-full space-y-2.5 text-xs sm:max-w-[260px]">
                          {payload.pieData.map((item) => (
                            <div key={item.name} className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-2">
                                <span
                                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: item.color }}
                                />
                                <span className="leading-snug text-slate-700">{item.name}</span>
                              </div>
                              <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                                {item.value}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4">
                      <h3 className="mb-3 text-sm font-bold text-slate-900">THEO DÕI ĐỘ HOÀN THIỆN VÀ NGUỒN DỮ LIỆU</h3>
                      <div className="space-y-2.5 text-sm">
                        <p>
                          <span className="text-slate-500">Tên cơ sở:</span>{" "}
                          <span className="font-medium text-slate-900">{payload.facility.name}</span>
                        </p>
                        <p>
                          <span className="text-slate-500">Mã HS:</span>{" "}
                          <span className="font-mono text-xs text-slate-900">{payload.sku.cnCode || "Chưa khai báo"}</span>
                        </p>
                        <p className="font-semibold text-red-700">
                          Cảnh báo: {gapRow ? "CẢNH BÁO ĐỎ: KHUYẾT SCOPE 3" : payload.dataGaps?.length ? "Còn thiếu dữ liệu" : "Không có red flag"}
                        </p>
                        {payload.dataGaps?.length ? (
                          <ul className="list-disc pl-5 text-xs text-red-700">
                            {payload.dataGaps.map((gap) => <li key={gap}>{gap}</li>)}
                          </ul>
                        ) : null}
                        <p>
                          <span className="text-slate-500">Dấu vết:</span> SHA-256 đã ghi nhận, chưa phải chứng nhận
                        </p>
                        <div>
                          <span className="text-slate-500">Tệp nguồn đã liên kết:</span>
                          {payload.evidence.length > 0 ? (
                            <ul className="mt-1 list-disc pl-5 text-emerald-800">
                              {payload.evidence.map((evidence) => (
                                <li key={evidence.sha256}>{evidence.fileName}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-xs text-slate-400">Chưa có chứng từ đính kèm.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab !== "overview" && (
                <div className="mt-5 rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-3 text-base font-bold text-slate-900">
                    {REPORT_TABS_V2.find((tab) => tab.key === activeTab)?.label}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-sm">
                      <tbody>
                        {(activeTab === "input"
                          ? payload.evidence.map((item) => ({
                              field: item.kind,
                              value: item.fileName,
                              source: item.lookupCode,
                              hash: item.sha256
                            }))
                          : activeTab === "iso14067"
                          ? payload.breakdownRows.map((item) => ({
                              field: item.stage,
                              value: item.formula,
                              source: item.source,
                              hash: item.kgCo2e.toFixed(4)
                            }))
                          : activeTab === "esgTt01"
                          ? payload.esgRows.map((item) => ({
                              field: item.scope,
                              value: item.tCO2e,
                              source: item.source,
                              hash: "tCO2e"
                            }))
                          : payload.cbamRows.map((item) => ({
                              field: item.field,
                              value: item.value,
                              source: "DG TAXUD",
                              hash: item.unit || ""
                            }))
                        ).map((row) => (
                          <tr key={`${row.field}-${row.value}`} className="border-b border-slate-100">
                            <td className="w-1/4 px-3 py-2.5 font-medium text-slate-900">{row.field}</td>
                            <td className="px-3 py-2.5 text-slate-700">{row.value}</td>
                            <td className="px-3 py-2.5 text-slate-600">{row.source}</td>
                            <td className="break-all px-3 py-2.5 font-mono text-xs text-slate-500">{row.hash}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                Nguồn tham chiếu: {payload.sources.join(" · ")}. Báo cáo này phục vụ review nội bộ, không phải chứng nhận,
                kết luận phù hợp ISO, hồ sơ CBAM đã nộp hoặc đảm bảo độc lập.
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReportPreviewModal;

