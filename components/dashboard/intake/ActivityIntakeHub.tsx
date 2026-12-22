"use client";

import { usePermissions } from "@/hooks/usePermissions";
import { useAuth } from "@/contexts/AuthContext";
import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  Loader2,
  ScanText,
  Trash2,
} from "lucide-react";
import SectionCard from "@/components/app/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isApiError } from "@/lib/apiClient";
import {
  intakeApi,
  smartImportApi,
  type IntakeDocumentType,
  type OcrIntakeDraft,
  type SmartImportDomain,
  type SmartImportJob,
} from "@/lib/waveCApi";

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const DOMAIN_OPTIONS: Array<{ value: SmartImportDomain; label: string; sampleCsv: string }> = [
  {
    value: "electricity_invoices",
    label: "Hóa đơn điện (Scope 2)",
    sampleCsv: "billing_month,facility_name,invoice_number,kwh,provider\n01/11/2026,Nhà máy chính,EVN-1101,125400,EVNSPC",
  },
  {
    value: "fuel_invoices",
    label: "Hóa đơn nhiên liệu (Scope 1)",
    sampleCsv: "billing_month,facility_name,fuel_type,quantity,unit\n01/11/2026,Nhà máy chính,LPG,1200,kg",
  },
  {
    value: "corporate_ghg_activity",
    label: "Hoạt động kiểm kê KNK",
    sampleCsv: "activity_date,facility_name,scope,source_name,quantity,unit\n01/11/2026,Xưởng nhuộm,1,Nồi hơi LPG,450,kg",
  },
  {
    value: "suppliers",
    label: "Nhà cung cấp (Scope 3)",
    sampleCsv: "supplier_name,supplier_email,material_supplied,country\nSợi Xanh VN,esg@soixanh.vn,Cotton tái chế,VN",
  },
  {
    value: "shipments",
    label: "Lô hàng vận chuyển",
    sampleCsv: "shipment_code,departure_date,origin_country,destination_country,transport_mode,distance_km,weight_kg\nSHP-2026-088,15/11/2026,VN,DE,sea,16800,12400",
  },
];

const DEMO_SAMPLE_OCR_TEXT =
  "Hóa đơn tiền điện EVNSPC · Số hóa đơn: EVN-2026-1109 · Ngày lập: 01/11/2026 · Nhà máy Bình Dương · Điện năng tiêu thụ: 38.500 kWh";

interface ActivityIntakeHubProps {
  demo?: boolean;
}

export default function ActivityIntakeHub({ demo = false }: ActivityIntakeHubProps) {
  const { isRoot, canMutate } = usePermissions();
  const { isDemoSession } = useAuth();
  const writable = isRoot && canMutate && !demo && !isDemoSession;
  const [shipment, setShipment] = useState("");
  const [mode, setMode] = useState<"ocr" | "smart_import">("ocr");

  // OCR State
  const [docType, setDocType] = useState<IntakeDocumentType>("electricity_invoice");
  const [filename, setFilename] = useState("hoa_don_evn_11_2026.txt");
  const [rawText, setRawText] = useState(demo ? DEMO_SAMPLE_OCR_TEXT : "");
  const [drafts, setDrafts] = useState<OcrIntakeDraft[]>([]);
  const [selectedDraft, setSelectedDraft] = useState<OcrIntakeDraft | null>(null);
  const [reviewerName, setReviewerName] = useState("");
  const [editMonth, setEditMonth] = useState("");
  const [editQty, setEditQty] = useState("");
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrMsg, setOcrMsg] = useState<string | null>(null);
  const [ocrErr, setOcrErr] = useState<string | null>(null);

  // Smart Import State
  const [domain, setDomain] = useState<SmartImportDomain>("electricity_invoices");
  const [csvText, setCsvText] = useState(demo ? DOMAIN_OPTIONS[0].sampleCsv : DOMAIN_OPTIONS[0].sampleCsv.split("\n")[0]);
  const [activeJob, setActiveJob] = useState<SmartImportJob | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importErr, setImportErr] = useState<string | null>(null);

  const loadDrafts = useCallback(async () => {
    try {
      setDrafts(await intakeApi.list());
    } catch {
      // Non-blocking in demo mode
    }
  }, []);

  useEffect(() => {
    void loadDrafts();
  }, [loadDrafts]);

  const selectForReview = (draft: OcrIntakeDraft) => {
    setSelectedDraft(draft);
    setEditMonth(String(draft.extractedFields.billingMonth ?? ""));
    setEditQty(String(draft.extractedFields.quantity ?? draft.extractedFields.netWeightKg ?? ""));
    setShipment(String(draft.extractedFields.shipmentReference ?? ""));
    setOcrErr(null);
    setOcrMsg(null);
  };

  const runExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) {
      setOcrErr("Vui lòng dán nội dung hóa đơn hoặc chọn file để trích xuất.");
      return;
    }
    setOcrBusy(true);
    setOcrErr(null);
    setOcrMsg(null);
    try {
      const draft = await intakeApi.extract({
        documentType: docType,
        filename: filename.trim() || "document.txt",
        rawText: rawText.trim(),
      });
      setOcrMsg("Đã bóc tách thành bản nháp (pending_review). Vui lòng đối chiếu bên phải và xác nhận.");
      setRawText(demo ? DEMO_SAMPLE_OCR_TEXT : "");
      await loadDrafts();
      selectForReview(draft);
    } catch (err) {
      setOcrErr(isApiError(err) ? err.message : "Không thể trích xuất chứng từ.");
    } finally {
      setOcrBusy(false);
    }
  };

  const confirmPromote = async () => {
    if (!selectedDraft) return;
    if (!reviewerName.trim()) {
      setOcrErr("Bắt buộc nhập họ tên người đối chiếu trước khi ghi vào hệ thống.");
      return;
    }
    setOcrBusy(true);
    setOcrErr(null);
    try {
      const updated = await intakeApi.confirmPromote(selectedDraft.id, reviewerName.trim(), {
        ...selectedDraft.extractedFields,
        billingMonth: editMonth || selectedDraft.extractedFields.billingMonth,
        ...(selectedDraft.documentType === "packing_list"
          ? { netWeightKg: Number(editQty), shipmentReference: shipment.trim() }
          : { quantity: Number(editQty) }),
      });
      setOcrMsg(`Đã xác nhận và ghi vào bảng ${updated.promotedTargetTable}.`);
      setSelectedDraft(updated);
      await loadDrafts();
    } catch (err) {
      setOcrErr(isApiError(err) ? err.message : "Không thể xác nhận bản nháp.");
    } finally {
      setOcrBusy(false);
    }
  };

  const discardDraft = async (id: string) => {
    await intakeApi.discard(id);
    if (selectedDraft?.id === id) setSelectedDraft(null);
    await loadDrafts();
  };

  const downloadTemplate = async () => {
    setImportErr(null);
    try {
      const blob = await smartImportApi.downloadTemplate(domain);
      saveBlob(blob, `WeaveCarbon_Template_${domain}.xlsx`);
    } catch (err) {
      setImportErr(isApiError(err) ? err.message : "Không tải được biểu mẫu.");
    }
  };

  const validateCsv = async () => {
    setImportBusy(true);
    setImportErr(null);
    setImportMsg(null);
    try {
      const job = await smartImportApi.validate({
        domain,
        filename: `${domain}_upload.csv`,
        csvText,
      });
      setActiveJob(job);
      setImportMsg(`Dry-Run xong: ${job.validRows}/${job.totalRows} dòng hợp lệ, ${job.errorRows} dòng lỗi.`);
    } catch (err) {
      setImportErr(isApiError(err) ? err.message : "Không kiểm tra được dữ liệu.");
    } finally {
      setImportBusy(false);
    }
  };

  const commitJob = async () => {
    if (!activeJob) return;
    setImportBusy(true);
    setImportErr(null);
    try {
      const res = await smartImportApi.commit(activeJob.id, `ui-${activeJob.id}`);
      setActiveJob(res.job);
      setImportMsg(`Đã ghi thành công ${res.job.committedCount} dòng hợp lệ vào hệ thống (an toàn chống ghi trùng).`);
    } catch (err) {
      setImportErr(isApiError(err) ? err.message : "Không ghi được dữ liệu.");
    } finally {
      setImportBusy(false);
    }
  };

  const downloadErrors = async () => {
    if (!activeJob) return;
    const blob = await smartImportApi.downloadErrorFile(activeJob.id);
    saveBlob(blob, `Errors_${activeJob.domain}.xlsx`);
  };

  return (
    <SectionCard
      title="Nhập liệu thông minh — OCR Split-View & Smart Excel Import"
      description="Giảm thao tác nhập tay hóa đơn điện EVN, nhiên liệu DO/LPG và dữ liệu hàng loạt với bước đối chiếu bắt buộc (không tự ghi vào số liệu chính thức)."
      actions={
        <div className="flex items-center gap-1 rounded-lg bg-muted p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode("ocr")}
            className={`rounded-md px-2.5 py-1 font-medium ${mode === "ocr" ? "bg-background text-primary shadow-xs" : "text-muted-foreground"}`}
          >
            <ScanText className="mr-1 inline h-3.5 w-3.5" /> OCR Hóa đơn
          </button>
          <button
            type="button"
            onClick={() => setMode("smart_import")}
            className={`rounded-md px-2.5 py-1 font-medium ${mode === "smart_import" ? "bg-background text-primary shadow-xs" : "text-muted-foreground"}`}
          >
            <FileSpreadsheet className="mr-1 inline h-3.5 w-3.5" /> Smart Import (Excel/CSV)
          </button>
        </div>
      }
    >
      {mode === "ocr" ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <form onSubmit={(e) => void runExtract(e)} className="space-y-3 rounded-xl border border-border bg-card/50 p-4">
            <h3 className="text-sm font-semibold text-foreground">1. Tải / Bóc tách chứng từ (VN EVN / DO / LPG)</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="ocr-doc-type" className="text-xs font-medium">Loại chứng từ</label>
                <select
                  id="ocr-doc-type"
                  className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as IntakeDocumentType)}
                >
                  <option value="electricity_invoice">Hóa đơn điện (EVN)</option>
                  <option value="fuel_invoice">Hóa đơn nhiên liệu (DO / LPG / FO)</option>
                  <option value="packing_list">Packing List / Phiếu đóng gói</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="ocr-filename" className="text-xs font-medium">Tên tệp chứng từ</label>
                <Input id="ocr-filename" value={filename} onChange={(e) => setFilename(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="ocr-raw-text" className="text-xs font-medium">Nội dung hóa đơn / Văn bản OCR</label>
              <textarea
                id="ocr-raw-text"
                rows={4}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="VD: Hóa đơn tiền điện EVNSPC · Số hóa đơn: EVN-2026-1109 · Ngày lập: 01/11/2026 · Điện năng tiêu thụ: 12.500 kWh"
                className="w-full rounded-md border border-input bg-background p-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="sm" disabled={!writable || ocrBusy} data-demo-target="activity-ocr-extract-btn">
                {ocrBusy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <FileUp className="mr-1.5 h-3.5 w-3.5" />}
                Bóc tách bản nháp (chưa ghi sổ)
              </Button>
              {demo && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  data-demo-target="activity-ocr-sample-btn"
                  onClick={() => {
                    setDocType("electricity_invoice");
                    setFilename("hoa_don_evn_11_2026.txt");
                    setRawText(DEMO_SAMPLE_OCR_TEXT);
                    setOcrErr(null);
                  }}
                >
                  Dùng hóa đơn EVN mẫu
                </Button>
              )}
            </div>
            {ocrMsg && <p className="text-xs text-primary">{ocrMsg}</p>}
            {ocrErr && <p role="alert" className="text-xs text-destructive">{ocrErr}</p>}
          </form>

          <div className="space-y-3 rounded-xl border border-border bg-card/50 p-4" data-demo-target="activity-ocr-result">
            <h3 className="text-sm font-semibold text-foreground">2. Đối chiếu Split-View & Xác nhận ghi sổ</h3>
            {!selectedDraft ? (
              <p className="text-xs text-muted-foreground">
                Chọn một bản nháp bên dưới hoặc bóc tách chứng từ mới ở khung bên trái để đối chiếu từng trường trước khi duyệt.
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">{selectedDraft.filename}</span>
                  <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-semibold">
                    Độ tin cậy: {Math.round(selectedDraft.confidenceScore * 100)}% · {selectedDraft.status}
                  </span>
                </div>
                {selectedDraft.warnings.length > 0 && (
                  <div className="rounded-lg border border-warning/40 bg-warning/10 p-2.5 text-warning">
                    {selectedDraft.warnings.map((w, i) => (
                      <p key={i}>
                        <AlertTriangle className="mr-1 inline h-3 w-3" /> {w}
                      </p>
                    ))}
                  </div>
                )}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    {selectedDraft.documentType === "packing_list" ? (
                      <label>Mã lô hàng
                        <Input value={shipment} onChange={(e) => setShipment(e.target.value)} />
                      </label>
                    ) : <>
                    <label htmlFor="ocr-edit-month" className="font-medium">Kỳ hóa đơn (YYYY-MM)</label>
                    <Input id="ocr-edit-month" value={editMonth} onChange={(e) => setEditMonth(e.target.value)} />
                    </>}
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="ocr-edit-qty" className="font-medium">
                      {selectedDraft.documentType === "packing_list" ? "Khối lượng (kg)" :
                        "Sản lượng (" + String(selectedDraft.extractedFields.unit ?? "") + ")"}
                    </label>
                    <Input id="ocr-edit-qty" type="number" value={editQty} onChange={(e) => setEditQty(e.target.value)} />
                  </div>
                </div>
                {selectedDraft.status === "pending_review" && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Input
                      aria-label="Họ tên người đối chiếu"
                      placeholder="Họ tên người đối chiếu *"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      className="h-8 max-w-xs text-xs"
                    />
                    <Button size="sm" disabled={!writable || ocrBusy} onClick={() => void confirmPromote()}>
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Xác nhận & Ghi sổ
                    </Button>
                    <Button size="sm" disabled={!writable || ocrBusy} variant="ghost" onClick={() => void discardDraft(selectedDraft.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                )}
              </div>
            )}

            {drafts.length > 0 && (
              <div className="mt-3 space-y-1.5 border-t border-border pt-3">
                <p className="text-[11px] font-semibold text-muted-foreground">Bản nháp gần đây ({drafts.length})</p>
                {drafts.slice(0, 5).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => selectForReview(d)}
                    className="flex w-full items-center justify-between rounded-lg border border-border/70 px-2.5 py-1.5 text-left text-xs hover:bg-muted"
                  >
                    <span className="truncate font-medium">{d.filename}</span>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{d.status}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="si-domain" className="text-xs font-medium">1. Chọn nhóm dữ liệu nhập</label>
              <select
                id="si-domain" disabled={!writable || importBusy}
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                value={domain}
                onChange={(e) => {
                  const next = e.target.value as SmartImportDomain;
                  setDomain(next);
                  const found = DOMAIN_OPTIONS.find((o) => o.value === next);
                  if (found) setCsvText(demo ? found.sampleCsv : found.sampleCsv.split("\n")[0]);
                  setActiveJob(null);
                }}
              >
                {DOMAIN_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button size="sm" variant="outline" className="h-9 w-full" onClick={() => void downloadTemplate()}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> Tải mẫu Excel (.xlsx)
              </Button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium">
              Chọn tệp Excel theo mẫu hoặc CSV
              <input type="file" accept=".xlsx,.csv" disabled={!writable || importBusy} className="block my-2"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  setActiveJob(null);
                  setImportMsg(null);
                  setImportErr(null);
                  setImportBusy(true);
                  try {
                    if (file.size > 10 * 1024 * 1024) throw new Error();
                    const xlsx = await import("@e965/xlsx");
                    const workbook = xlsx.read(await file.arrayBuffer(), { type: "array", raw: true, cellDates: true, sheetRows: 2003 });
                    const sheet = workbook.Sheets[workbook.SheetNames[0]];
                    const data = xlsx.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, dateNF: "yyyy-mm-dd", blankrows: false });
                    if (data[1]?.[0] && /^(Kỳ hóa đơn|Ngày hoạt động|Tên nhà cung cấp|Mã lô hàng)/.test(data[1][0])) data.splice(1, 1);
                    if (data.length < 2 || data.length > 2001) throw new Error();
                    setCsvText(xlsx.utils.sheet_to_csv(xlsx.utils.aoa_to_sheet(data)));
                  } catch {
                    setCsvText("");
                    setImportErr("Kiểm tra định dạng tệp, kích thước tối đa 10 MB và số dòng từ 1 đến 2.000.");
                  } finally {
                    setImportBusy(false);
                  }
                }} />
            </label>
            <label htmlFor="si-csv" className="text-xs font-medium">2. Dán dữ liệu CSV để chạy kiểm tra Dry-Run (hỗ trợ ngày DD/MM/YYYY giờ VN)</label>
            <textarea
              id="si-csv"
              rows={4}
              value={csvText}
              disabled={!writable || importBusy}
              onChange={(e) => { setActiveJob(null); setImportMsg(null); setCsvText(e.target.value); }}
              className="w-full rounded-md border border-input bg-background p-2.5 font-mono text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={!writable || importBusy} onClick={() => void validateCsv()}>
              {importBusy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
              Kiểm tra thử (Dry-Run)
            </Button>
            {activeJob && activeJob.errorRows > 0 && (
              <Button size="sm" variant="outline" onClick={() => void downloadErrors()}>
                <Download className="mr-1.5 h-3.5 w-3.5" /> Tải file dòng lỗi ({activeJob.errorRows})
              </Button>
            )}
            {activeJob && activeJob.validRows > 0 && activeJob.status === "validated" && (
              <Button size="sm" disabled={!writable || importBusy} onClick={() => void commitJob()}>
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> 3. Ghi {activeJob.validRows} dòng hợp lệ
              </Button>
            )}
          </div>

          {importMsg && <p className="text-xs text-primary">{importMsg}</p>}
          {importErr && <p role="alert" className="text-xs text-destructive">{importErr}</p>}

          {activeJob?.rowErrors && activeJob.rowErrors.length > 0 && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs">
              <p className="font-semibold text-destructive">Chi tiết lỗi kiểm tra:</p>
              <ul className="mt-1.5 space-y-1">
                {activeJob.rowErrors.slice(0, 10).map((e) => (
                  <li key={e.rowNumber}>
                    Dòng {e.rowNumber}: {e.errors.join("; ")}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </SectionCard>
  );
}
