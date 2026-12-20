"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { aiReportFileName, type AiReport, type AiReportFileKind } from "@/lib/aiReportsApi";
import { loadPreviewFile, saveBlob } from "@/lib/aiReportPreviewFiles";
import { cn } from "@/lib/utils";

// pdf.js và exceljs chỉ nạp khi mở màn xem trước.
const PdfPagesPreview = dynamic(() => import("./PdfPagesPreview"), { ssr: false });
const XlsxSheetsPreview = dynamic(() => import("./XlsxSheetsPreview"), { ssr: false });

interface Props {
  open: boolean;
  report: AiReport | null;
  onOpenChange: (open: boolean) => void;
}

const TILE_STYLE = {
  pass: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  blocker: "border-rose-200 bg-rose-50 text-rose-900",
  info: "border-sky-200 bg-sky-50 text-sky-900",
} as const;

/** Xem trước PDF/Excel của báo cáo AI trước khi tải; nút tải lưu đúng tệp đang xem. */
export default function AiReportPreviewDialog({ open, report, onOpenChange }: Props) {
  const defaultTab: AiReportFileKind = report?.hasPdf ? "pdf" : "xlsx";
  const [tab, setTab] = useState<AiReportFileKind>(defaultTab);
  const [blobs, setBlobs] = useState<Partial<Record<AiReportFileKind, Blob>>>({});
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const available = useCallback((kind: AiReportFileKind) => (kind === "pdf" ? Boolean(report?.hasPdf) : Boolean(report?.hasXlsx)), [report]);

  useEffect(() => {
    if (!open || !report || !available(tab) || blobs[tab]) return;
    let cancelled = false;
    loadPreviewFile(report.id, tab)
      .then((blob) => { if (!cancelled) setBlobs((prev) => ({ ...prev, [tab]: blob })); })
      .catch((e: unknown) => { if (!cancelled) setError(e instanceof Error && e.message ? e.message : "Không tải được tệp để xem trước."); });
    return () => { cancelled = true; };
  }, [open, report, tab, blobs, attempt, available]);

  const save = async (kind: AiReportFileKind) => {
    if (!report) return;
    try {
      const blob = blobs[kind] ?? (await loadPreviewFile(report.id, kind));
      saveBlob(blob, aiReportFileName(report, kind));
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Không tải được tệp.");
    }
  };

  const retry = () => {
    setError(null);
    setAttempt((n) => n + 1);
  };
  const onPreviewError = useCallback((message: string) => setError(message), []);
  const checks = report?.checks;
  const blob = blobs[tab];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-demo-target="report-preview-dialog"
        className="flex h-[94vh] w-[calc(100%-1rem)] max-w-5xl flex-col gap-3 p-4 sm:h-[90vh] sm:p-6"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-primary" aria-hidden />
            Xem trước báo cáo
          </DialogTitle>
          <DialogDescription>
            {report ? `${report.code} · ${report.title}${report.periodLabel ? ` · ${report.periodLabel}` : ""}` : ""}
          </DialogDescription>
        </DialogHeader>

        {checks ? (
          <div aria-label="Kiểm tra trước khi phát hành" className="grid grid-cols-4 gap-2">
            {(["pass", "warning", "blocker", "info"] as const).map((level) => (
              <div key={level} className={cn("rounded-lg border px-2.5 py-1.5", TILE_STYLE[level])}>
                <span className="block text-base font-bold leading-tight">{checks[level]}</span>
                <span className="block text-[10px] font-medium tracking-wide">{level.toUpperCase()}</span>
              </div>
            ))}
          </div>
        ) : null}

        <Tabs value={tab} onValueChange={(v) => { setError(null); setTab(v as AiReportFileKind); }}>
          <TabsList>
            <TabsTrigger value="pdf" disabled={!available("pdf")} data-demo-target="report-tab-pdf">PDF</TabsTrigger>
            <TabsTrigger value="xlsx" disabled={!available("xlsx")} data-demo-target="report-tab-xlsx">Excel</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="min-h-0 flex-1 overflow-y-auto rounded-xl bg-muted/60 p-2 sm:p-4">
          {error ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p role="alert" className="text-sm text-rose-700">{error}</p>
              <Button variant="outline" size="sm" onClick={retry}>Thử lại</Button>
            </div>
          ) : !available(tab) ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Báo cáo này chưa có tệp {tab === "pdf" ? "PDF" : "Excel"}.</p>
          ) : !blob ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Đang tải tệp…</p>
          ) : tab === "pdf" ? (
            <PdfPagesPreview key={`${report?.id}:pdf`} blob={blob} onError={onPreviewError} />
          ) : (
            <XlsxSheetsPreview key={`${report?.id}:xlsx`} blob={blob} onError={onPreviewError} />
          )}
        </div>

        <DialogFooter className="flex-row flex-wrap gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => void save("xlsx")} disabled={!available("xlsx")}>
            <Download className="mr-1.5 h-4 w-4" aria-hidden />Tải Excel
          </Button>
          <Button onClick={() => void save("pdf")} disabled={!available("pdf")}>
            <Download className="mr-1.5 h-4 w-4" aria-hidden />Tải PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
