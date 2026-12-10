"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertCircle, FileSpreadsheet, FileText, Leaf, Loader2, Lock, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { aiReportSharesApi, type AiReportFileKind, type PublicSharePayload } from "@/lib/aiReportsApi";
import { isApiError } from "@/lib/apiClient";

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PublicAiReportSharePage() {
  const params = useParams<{ token: string }>();
  const token = String(params?.token || "");
  const [payload, setPayload] = useState<PublicSharePayload | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(true);
  const [pinLoading, setPinLoading] = useState(false);
  const [downloading, setDownloading] = useState<AiReportFileKind | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (accToken?: string | null) => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const data = await aiReportSharesApi.publicGet(token, accToken);
        setPayload(data);
      } catch (e) {
        setError(isApiError(e) ? e.message : "Liên kết chia sẻ không hợp lệ hoặc đã hết hạn.");
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    void load(null);
  }, [load]);

  const submitPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setPinLoading(true);
    setError(null);
    try {
      const res = await aiReportSharesApi.publicVerifyPin(token, pin.trim());
      setAccessToken(res.accessToken);
      await load(res.accessToken);
    } catch (err) {
      setError(isApiError(err) ? err.message : "Mã PIN không chính xác.");
    } finally {
      setPinLoading(false);
    }
  };

  const download = async (format: AiReportFileKind) => {
    setDownloading(format);
    setError(null);
    try {
      const blob = await aiReportSharesApi.publicDownload(token, format, accessToken);
      const code = payload?.preview?.code ?? "WeaveCarbon_Report";
      saveBlob(blob, `${code}_Shared.${format}`);
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không thể tải file.");
    } finally {
      setDownloading(null);
    }
  };

  const en = payload?.preview?.locale === "en";

  return (
    <div className="min-h-screen bg-muted/30 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex items-center justify-between rounded-2xl border border-border bg-background px-6 py-4 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-base font-semibold text-foreground">WeaveCarbon</p>
              <p className="text-xs text-muted-foreground">
                {en ? "Controlled External Report Viewer" : "Cổng xem báo cáo chia sẻ có kiểm soát"}
              </p>
            </div>
          </div>
          {payload?.share?.recipientName && (
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              {en ? "Shared with:" : "Chia sẻ cho:"} {payload.share.recipientName}
            </span>
          )}
        </header>

        {loading && (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-background py-20 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
          </div>
        )}

        {error && !loading && (
          <div role="alert" className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">{en ? "Access unavailable" : "Không thể truy cập"}</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {!loading && payload?.pinRequired && (
          <form onSubmit={(e) => void submitPin(e)} className="mx-auto max-w-md space-y-4 rounded-2xl border border-border bg-background p-6 shadow-sm">
            <div className="flex items-center gap-2 text-primary">
              <Lock className="h-5 w-5" />
              <h1 className="font-display text-lg font-semibold text-foreground">PIN Required / Yêu cầu mã PIN</h1>
            </div>
            <p className="text-xs text-muted-foreground">
              Shared with <strong>{payload.recipientName}</strong>. Enter the PIN provided by the sender to view and download this report.
            </p>
            <Input
              type="password"
              placeholder="Enter PIN / Nhập mã PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
            <Button type="submit" className="w-full" disabled={pinLoading}>
              {pinLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Unlock Report / Mở khóa báo cáo
            </Button>
          </form>
        )}

        {!loading && payload && !payload.pinRequired && payload.preview && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-xs text-foreground">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <p>{payload.disclaimer}</p>
            </div>

            <section className="rounded-2xl border border-border bg-background p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-primary">{payload.preview.code}</span>
                    <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                      {payload.preview.locale}
                    </span>
                    {payload.preview.useSample && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">DEMO</span>
                    )}
                  </div>
                  <h1 className="mt-1 font-display text-2xl font-bold text-foreground">{payload.preview.title}</h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {[payload.preview.companyName, payload.preview.periodLabel, payload.preview.subjectLabel]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {payload.preview.hasPdf && (
                    <Button size="sm" disabled={downloading === "pdf"} onClick={() => void download("pdf")}>
                      {downloading === "pdf" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <FileText className="mr-1.5 h-4 w-4" />}
                      {en ? "Download PDF" : "Tải PDF"}
                    </Button>
                  )}
                  {payload.preview.hasXlsx && (
                    <Button size="sm" variant="outline" disabled={downloading === "xlsx"} onClick={() => void download("xlsx")}>
                      {downloading === "xlsx" ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <FileSpreadsheet className="mr-1.5 h-4 w-4" />}
                      {en ? "Download XLSX" : "Tải XLSX"}
                    </Button>
                  )}
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {payload.preview.kpis.map((k) => (
                  <div key={k.id} className="rounded-xl border border-border bg-card p-4">
                    <p className="text-xs text-muted-foreground">{k.label}</p>
                    <p className="mt-1 font-display text-xl font-bold text-foreground">
                      {k.value !== null && k.value !== undefined
                        ? k.value.toLocaleString(en ? "en-US" : "vi-VN", { maximumFractionDigits: 2 })
                        : "—"}{" "}
                      <span className="text-xs font-normal text-muted-foreground">{k.unit ?? ""}</span>
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {payload.preview.summary.length > 0 && (
              <section className="rounded-2xl border border-border bg-background p-6 shadow-sm">
                <h2 className="font-display text-base font-semibold text-foreground">
                  {en ? "Executive Summary" : "Tóm tắt chính"}
                </h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {payload.preview.summary.map((s, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-3 rounded-lg border border-border/70 p-3">
                      <span>{s.statement}</span>
                      <span className="shrink-0 font-mono text-xs text-primary">{s.refs.join(", ")}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {payload.preview.answers.length > 0 && (
              <section className="rounded-2xl border border-border bg-background p-6 shadow-sm">
                <h2 className="font-display text-base font-semibold text-foreground">
                  {en ? "Findings & Assessment" : "Kết quả & nhận định"}
                </h2>
                <div className="mt-4 space-y-4">
                  {payload.preview.answers.map((a, idx) => (
                    <div key={a.questionId} className="rounded-xl border border-border/70 p-4">
                      <p className="font-mono text-xs font-semibold text-primary">
                        {en ? `QUESTION ${idx + 1}` : `CÂU ${idx + 1}`}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-foreground">{a.question}</p>
                      <p className="mt-2 text-sm text-foreground">{a.conclusion}</p>
                      {a.evidence.length > 0 && (
                        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                          {a.evidence.map((e, i) => (
                            <li key={i}>
                              • {e.text} {e.ref ? <span className="font-mono text-primary">[{e.ref}]</span> : null}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
