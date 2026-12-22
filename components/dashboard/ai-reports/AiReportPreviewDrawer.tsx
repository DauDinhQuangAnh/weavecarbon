"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AlertTriangle, ExternalLink, FileSpreadsheet, FileText, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatusPill, { type PillTone } from "@/components/app/StatusPill";
import { aiReportsApi, type AiReport, type AiReportFileKind, type AiReportPreview } from "@/lib/aiReportsApi";
import { isApiError } from "@/lib/apiClient";

type TabKey = "overview" | "qa" | "gaps" | "pdf";

const STATUS_TONE: Record<string, PillTone> = {
  ok: "positive",
  watch: "warning",
  risk: "critical",
  missing: "neutral",
};

const fmtNum = (value: number | null | undefined, locale: "vi" | "en" = "vi") => {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toLocaleString(locale === "en" ? "en-US" : "vi-VN", { maximumFractionDigits: 2 });
};

interface AiReportPreviewDrawerProps {
  report: AiReport | null;
  onClose: () => void;
  onDownload: (report: AiReport, kind: AiReportFileKind) => void;
}

export default function AiReportPreviewDrawer(props: AiReportPreviewDrawerProps) {
  return props.report ? <PreviewContent key={props.report.id} {...props} /> : null;
}

function PreviewContent({ report, onClose, onDownload }: AiReportPreviewDrawerProps) {
  const [tab, setTab] = useState<TabKey>("overview");
  const [preview, setPreview] = useState<AiReportPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  const reportId = report?.id;
  useEffect(() => {
    if (!reportId) return;
    let alive = true;
    aiReportsApi
      .preview(reportId)
      .then((data) => {
        if (alive) setPreview(data);
      })
      .catch((e) => {
        if (alive) setError(isApiError(e) ? e.message : "Không thể tải bản xem nhanh.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [reportId]);

  useEffect(() => {
    if (!report || tab !== "pdf" || !report.hasPdf) return;
    let alive = true;
    let createdUrl: string | null = null;
    aiReportsApi
      .download(report.id, "pdf")
      .then((blob) => {
        if (!alive) return;
        createdUrl = URL.createObjectURL(blob);
        setPdfUrl(createdUrl);
      })
      .catch(() => {
        if (alive) setPdfUrl(null);
      })
      .finally(() => {
        if (alive) setPdfLoading(false);
      });
    return () => {
      alive = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
      setPdfUrl(null);
    };
  }, [report, tab]);

  if (!report) return null;

  const locale = preview?.locale ?? report.locale ?? "vi";

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Xem nhanh báo cáo ${report.code}`}
      className="fixed inset-0 z-[80] flex justify-end bg-black/40 backdrop-blur-[1px]"
    >
      <div className="flex h-full w-full max-w-3xl flex-col bg-background shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-primary">{report.code}</span>
              <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium uppercase">
                {locale}
              </span>
              {report.useSample && (
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">DEMO</span>
              )}
            </div>
            <h2 className="mt-1 font-display text-base font-semibold text-foreground">{report.title}</h2>
            <p className="text-xs text-muted-foreground">
              {[report.periodLabel, report.subjectLabel].filter(Boolean).join(" · ") || "—"}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {report.hasXlsx && (
              <Button size="sm" variant="outline" onClick={() => onDownload(report, "xlsx")}>
                <FileSpreadsheet className="h-3.5 w-3.5" /> XLSX
              </Button>
            )}
            {report.hasPdf && (
              <Button size="sm" variant="outline" onClick={() => onDownload(report, "pdf")}>
                <FileText className="h-3.5 w-3.5" /> PDF
              </Button>
            )}
            <Button size="icon" variant="ghost" aria-label="Đóng xem nhanh" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex gap-1 border-b border-border px-5 pt-2">
          {(
            [
              ["overview", "Tổng quan & KPI"],
              ["qa", `Hỏi & Đáp (${preview?.answers.length ?? 0})`],
              ["gaps", `Khoảng trống (${preview?.quality.gaps.length ?? 0})`],
              ...(report.hasPdf ? [["pdf", "Xem PDF"]] : []),
            ] as Array<[TabKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => { if (key !== tab) { setPdfLoading(key === "pdf"); setTab(key); } }}
              className={`border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
                tab === key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading && (
            <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Đang tải dữ liệu báo cáo…
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              {error}
            </p>
          )}
          {!loading && preview && tab === "overview" && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {preview.kpis.map((k) => (
                  <div key={k.id} className="rounded-xl border border-border bg-card p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] text-muted-foreground">{k.id}</span>
                      <StatusPill label={k.status} tone={STATUS_TONE[k.status] ?? "neutral"} />
                    </div>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">{k.label}</p>
                    <p className="mt-1 font-display text-lg font-bold text-foreground">
                      {fmtNum(k.value, locale)}{" "}
                      <span className="text-xs font-normal text-muted-foreground">{k.unit ?? ""}</span>
                    </p>
                    {k.changePct !== null && k.changePct !== undefined && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {k.changePct >= 0 ? "+" : ""}
                        {fmtNum(k.changePct, locale)}% so với kỳ trước
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {preview.summary.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Điểm chính (AI)
                  </h3>
                  <ul className="space-y-2">
                    {preview.summary.map((s, idx) => (
                      <li key={idx} className="rounded-lg border border-border bg-card/60 p-3 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-foreground">{s.statement}</p>
                          <Link
                            href={s.actionUrl}
                            onClick={onClose}
                            className="shrink-0 font-mono text-[11px] text-primary hover:underline"
                          >
                            {s.refs.join(", ") || "Xem"}
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-xl border border-border bg-muted/30 p-3.5 text-xs">
                <p className="font-semibold text-foreground">Chất lượng dữ liệu (QUALITY)</p>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-background p-2">
                    <p className="text-[11px] text-muted-foreground">Đạt L3+</p>
                    <p className="font-semibold">{preview.quality.l3PlusPct ?? "—"}%</p>
                  </div>
                  <div className="rounded-lg bg-background p-2">
                    <p className="text-[11px] text-muted-foreground">Có chứng từ</p>
                    <p className="font-semibold">{preview.quality.evidencePct ?? "—"}%</p>
                  </div>
                  <div className="rounded-lg bg-background p-2">
                    <p className="text-[11px] text-muted-foreground">Đã xác nhận</p>
                    <p className="font-semibold">{preview.quality.verifiedPct ?? "—"}%</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!loading && preview && tab === "qa" && (
            <div className="space-y-3">
              {preview.answers.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có đánh giá AI cho báo cáo này.</p>
              ) : (
                preview.answers.map((a, idx) => (
                  <div key={a.questionId} className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-primary">
                        Q{idx + 1} · {a.questionId}
                      </span>
                      <StatusPill label={a.status} tone={STATUS_TONE[a.status] ?? "neutral"} />
                    </div>
                    <p className="mt-1 text-sm font-semibold text-foreground">{a.question}</p>
                    <p className="mt-2 text-sm text-foreground">{a.conclusion}</p>
                    {a.evidence.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                        {a.evidence.map((e, i) => (
                          <li key={i} className="flex items-start justify-between gap-2">
                            <span>• {e.text}</span>
                            {e.ref && (
                              <Link
                                href={e.actionUrl}
                                onClick={onClose}
                                className="shrink-0 font-mono text-primary hover:underline"
                              >
                                {e.ref}
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    {a.actions.length > 0 && (
                      <div className="mt-2.5 rounded-lg bg-muted/50 px-3 py-2 text-xs text-foreground">
                        <span className="font-semibold">Nên làm:</span> {a.actions.join("; ")}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {!loading && preview && tab === "gaps" && (
            <div className="space-y-3">
              {preview.quality.gaps.length === 0 ? (
                <p className="text-sm text-muted-foreground">Không ghi nhận khoảng trống dữ liệu nào.</p>
              ) : (
                preview.quality.gaps.map((g) => (
                  <div
                    key={g.ref}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-3.5 w-3.5 text-warning" />
                        <span className="font-mono text-xs font-semibold text-primary">{g.ref}</span>
                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px]">{g.risk}</span>
                      </div>
                      <p className="text-sm font-medium text-foreground">{g.group}</p>
                      <p className="text-xs text-muted-foreground">{g.action}</p>
                    </div>
                    <Link
                      href={g.actionUrl}
                      onClick={onClose}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
                    >
                      Xử lý ngay <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                ))
              )}
            </div>
          )}

          {!loading && tab === "pdf" && (
            <div className="h-[72vh] w-full">
              {pdfLoading && (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Đang tải file PDF…
                </div>
              )}
              {!pdfLoading && pdfUrl && (
                <iframe
                  src={pdfUrl}
                  title={`PDF ${report.code}`}
                  className="h-full w-full rounded-lg border border-border"
                />
              )}
              {!pdfLoading && !pdfUrl && (
                <p className="text-sm text-muted-foreground">
                  Không hiển thị được PDF trực tiếp. Vui lòng dùng nút Tải PDF ở góc trên.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
