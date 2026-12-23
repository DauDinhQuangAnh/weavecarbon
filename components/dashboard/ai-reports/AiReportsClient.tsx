"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CheckCircle2, Download, Eye, FileSpreadsheet, FileText, GitCompareArrows, Globe2, Loader2, RefreshCw, Share2, Sparkles } from "lucide-react";
import PageHeader from "@/components/app/PageHeader";
import SectionCard from "@/components/app/SectionCard";
import StatusPill, { type PillTone } from "@/components/app/StatusPill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isDemoPath } from "@/lib/demo/routes";
import { isApiError } from "@/lib/apiClient";
import { fetchProducts } from "@/lib/products/productsQueries";
import {
  aiReportFileName,
  aiReportsApi,
  isTerminalAiReportStatus,
  type AiReport,
  type AiReportCode,
  type AiReportDefinition,
  type AiReportFileKind,
  type AiReportLocale,
  type AiReportParam,
  type AiReportStatus,
} from "@/lib/aiReportsApi";
import { cn } from "@/lib/utils";
import { useOptionalAuth } from "@/contexts/AuthContext";
import { useWorkspaceProfile } from "@/hooks/useWorkspaceProfile";
import {
  WORKSPACE_MODE_META,
  isAiReportRecommendedForProfile,
} from "@/lib/workspace/workspaceProfile";
import { aiReportGroupLabel } from "@/lib/aiReportGroups";
import { saveBlob } from "@/lib/aiReportPreviewFiles";
import AiReportScanDialog from "./AiReportScanDialog";
import AiReportPreviewDialog from "./AiReportPreviewDialog";
import AiReportPreviewDrawer from "./AiReportPreviewDrawer";
import AiReportCompareModal from "./AiReportCompareModal";
import AiReportShareModal from "./AiReportShareModal";
import AiReportSchedulesPanel from "./AiReportSchedulesPanel";

const POLL_MS = 3000;

const STATUS: Record<AiReportStatus, { label: string; tone: PillTone }> = {
  queued: { label: "Đang chờ", tone: "neutral" },
  computing: { label: "Đang tính số liệu", tone: "info" },
  data_ready: { label: "Đã có số liệu", tone: "info" },
  assessing: { label: "AI đang đánh giá", tone: "info" },
  completed: { label: "Hoàn tất", tone: "positive" },
  partial: { label: "Chỉ có XLSX", tone: "warning" },
  failed: { label: "Lỗi", tone: "critical" },
};

const fieldClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

const errorMessage = (error: unknown) =>
  isApiError(error) ? error.message : error instanceof Error ? error.message : "Có lỗi xảy ra, vui lòng thử lại.";

function previousMonth(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function defaultValue(param: AiReportParam): string {
  if (param.type === "period") return previousMonth();
  if (param.type === "year") return String(new Date().getFullYear() - 1);
  if (param.type === "select") return param.options?.[0]?.value ?? "";
  return "";
}

/** Chuyển giá trị form sang tham số gửi máy chủ: bỏ trường trống, năm là số. */
function toParams(definition: AiReportDefinition, values: Record<string, string>) {
  const params: Record<string, unknown> = {};
  for (const p of definition.params) {
    const raw = (values[p.key] ?? "").trim();
    if (!raw) continue;
    params[p.key] = p.type === "year" ? Number(raw) : raw;
  }
  return params;
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

interface ProductOption {
  id: string;
  label: string;
}

function ParamField({
  param,
  value,
  onChange,
  useSample,
  products,
}: {
  param: AiReportParam;
  value: string;
  onChange: (value: string) => void;
  useSample: boolean;
  products: ProductOption[];
}) {
  const id = `ai-param-${param.key}`;
  let control: React.ReactNode;
  if (param.type === "select") {
    control = (
      <select id={id} className={fieldClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {(param.options ?? []).map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  } else if (param.type === "product") {
    control = (
      <select id={id} className={fieldClass} value={value} disabled={useSample} onChange={(e) => onChange(e.target.value)}>
        <option value="">{`${param.emptyLabel ?? "Sản phẩm phát thải cao nhất"}${useSample ? " (dữ liệu mẫu)" : ""}`}</option>
        {!useSample && products.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
      </select>
    );
  } else {
    const type = param.type === "year" ? "number" : param.type === "date" ? "date" : "text";
    control = (
      <Input
        id={id}
        type={type}
        value={value}
        placeholder={param.placeholder ?? (param.type === "period" ? "2026-11 hoặc 2026-Q4" : undefined)}
        min={param.type === "year" ? 2020 : undefined}
        max={param.type === "year" ? 2100 : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium text-foreground">
        {param.label}
      </label>
      {control}
      {param.help && <p className="text-[11px] text-muted-foreground">{param.help}</p>}
    </div>
  );
}

function ReviewControl({ report, onSaved }: { report: AiReport; onSaved: (report: AiReport) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (report.reviewedBy) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Đã xem bởi {report.reviewedBy}
      </span>
    );
  }
  if (!open) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        Đánh dấu đã xem
      </Button>
    );
  }
  const inputId = `ai-review-${report.id}`;
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      onSaved(await aiReportsApi.review(report.id, name));
      setOpen(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <label htmlFor={inputId} className="sr-only">Tên người xem</label>
        <Input id={inputId} className="h-8 w-40 text-xs" placeholder="Họ tên người xem" value={name} onChange={(e) => setName(e.target.value)} />
        <Button size="sm" disabled={busy} onClick={save}>Lưu</Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>Hủy</Button>
      </div>
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

export default function AiReportsClient() {
  const pathname = usePathname() ?? "";
  const demo = isDemoPath(pathname);
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const isDemoSession = auth?.isDemoSession ?? false;
  const { profile: workspaceProfile } = useWorkspaceProfile(
    user?.company_id ? { id: user.company_id } : null,
    demo || isDemoSession
  );
  const [showAllDefinitions, setShowAllDefinitions] = useState(
    () => !workspaceProfile.configured
  );
  const [definitions, setDefinitions] = useState<AiReportDefinition[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AiReportCode>("BC-01");
  const [values, setValues] = useState<Record<string, string>>({});
  const [useSample, setUseSample] = useState(demo);
  const [locale, setLocale] = useState<AiReportLocale>("vi");
  const [submitting, setSubmitting] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [reports, setReports] = useState<AiReport[]>([]);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [previewReport, setPreviewReport] = useState<AiReport | null>(null);
  const [shareReport, setShareReport] = useState<AiReport | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const productsLoaded = useRef(false);
  // Hộp thoại quét (mỗi lần bấm "Tạo báo cáo" là một lượt mới) và hộp thoại xem trước.
  const [scan, setScan] = useState<{ run: number; reportId: string | null } | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, AiReport>>({});

  const canCompare = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of reports) {
      if (r.status !== "completed" && r.status !== "partial") continue;
      counts.set(r.code, (counts.get(r.code) ?? 0) + 1);
      if ((counts.get(r.code) ?? 0) >= 2) return true;
    }
    return false;
  }, [reports]);

  const recommendedDefinitions = useMemo(
    () => definitions.filter((d) => isAiReportRecommendedForProfile(d.code, workspaceProfile)),
    [definitions, workspaceProfile]
  );
  const visibleDefinitions = useMemo(
    () => (showAllDefinitions || recommendedDefinitions.length === 0 ? definitions : recommendedDefinitions),
    [definitions, recommendedDefinitions, showAllDefinitions]
  );
  const definition = useMemo(
    () => visibleDefinitions.find((d) => d.code === selected) ?? visibleDefinitions[0] ?? definitions[0],
    [definitions, visibleDefinitions, selected]
  );

  const refresh = useCallback(async () => {
    try {
      setReports(await aiReportsApi.list());
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    let alive = true;
    aiReportsApi
      .definitions()
      .then((list) => alive && setDefinitions(list))
      .catch((e) => alive && setLoadError(errorMessage(e)));
    void refresh();
    return () => {
      alive = false;
    };
  }, [refresh]);

  useEffect(() => {
    if (!definition) return;
    setValues(Object.fromEntries(definition.params.map((p) => [p.key, defaultValue(p)])));
    setBlocked(null);
  }, [definition]);

  const needsProducts = !useSample && !demo && Boolean(definition?.params.some((p) => p.type === "product"));
  useEffect(() => {
    if (!needsProducts || productsLoaded.current) return;
    productsLoaded.current = true;
    fetchProducts({ status: "all", page_size: 100, sort_by: "total_co2e", sort_order: "desc", view: "summary" })
      .then((result) =>
        setProducts(result.items.map((p) => ({ id: p.id, label: [p.productCode, p.productName].filter(Boolean).join(" — ") })))
      )
      .catch(() => setProducts([]));
  }, [needsProducts]);

  const pending = reports.some((r) => !isTerminalAiReportStatus(r.status));
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => void refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [pending, refresh]);

  const upsert = (report: AiReport) =>
    setReports((current) => [report, ...current.filter((r) => r.id !== report.id)].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));

  const create = async () => {
    if (!definition) return;
    setSubmitting(true);
    setBlocked(null);
    const run = Date.now();
    setScan({ run, reportId: null });
    try {
      const created = await aiReportsApi.create({
        code: definition.code,
        params: toParams(definition, values),
        useSample,
        ...(locale !== "vi" ? { locale } : {}),
      });
      upsert(created);
      setScan((current) => (current && current.run === run ? { run, reportId: created.id } : current));
    } catch (e) {
      setScan(null);
      setBlocked(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  const download = async (report: AiReport, kind: AiReportFileKind) => {
    setDownloading(`${report.id}:${kind}`);
    setActionError(null);
    try {
      saveBlob(await aiReportsApi.download(report.id, kind), aiReportFileName(report, kind));
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setDownloading(null);
    }
  };

  // Chi tiết (kèm kiểm tra phát hành + số liệu đã quét) chỉ lấy khi báo cáo đã xong và đang được xem.
  const scanListed = scan?.reportId ? reports.find((r) => r.id === scan.reportId) ?? null : null;
  const wantDetail = [scanListed && isTerminalAiReportStatus(scanListed.status) ? scanListed.id : null, previewId].filter(
    (id): id is string => Boolean(id)
  );
  const wantKey = wantDetail.join(",");
  useEffect(() => {
    for (const id of wantKey ? wantKey.split(",") : []) {
      const listed = reports.find((r) => r.id === id);
      const known = details[id];
      if (known && listed && known.status === listed.status && known.reviewedBy === listed.reviewedBy) continue;
      aiReportsApi
        .get(id)
        .then((detail) => setDetails((prev) => ({ ...prev, [id]: detail })))
        .catch(() => undefined);
    }
  }, [wantKey, reports, details]);

  const withDetail = (report: AiReport | null) => (report && details[report.id]?.status === report.status ? { ...report, ...details[report.id] } : report);
  const scanReport = withDetail(scanListed);
  const previewDialogReport = withDetail(previewId ? reports.find((r) => r.id === previewId) ?? details[previewId] ?? null : null);

  const reassess = async (report: AiReport) => {
    setActionError(null);
    try {
      upsert(await aiReportsApi.reassess(report.id));
    } catch (e) {
      setActionError(errorMessage(e));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Báo cáo AI"
        description="Mỗi báo cáo gồm file XLSX số liệu do hệ thống tính và file PDF đánh giá, đề xuất do AI viết dựa trên chính số liệu đó."
      />

      {loadError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {loadError}
        </p>
      )}

      {definitions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card/60 px-3.5 py-2 text-xs">
          <span className="text-muted-foreground">
            Chế độ hiện tại:{" "}
            <strong className="text-foreground">
              {WORKSPACE_MODE_META[workspaceProfile.mode].shortLabel}
            </strong>{" "}
            · Đang hiển thị <strong>{visibleDefinitions.length}</strong> / {definitions.length} mẫu báo cáo
          </span>
          <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => setShowAllDefinitions(false)}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors",
                !showAllDefinitions
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Phù hợp chế độ ({recommendedDefinitions.length})
            </button>
            <button
              type="button"
              onClick={() => setShowAllDefinitions(true)}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors",
                showAllDefinitions
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Tất cả ({definitions.length})
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {visibleDefinitions.map((d) => {
          const active = d.code === definition?.code;
          return (
            <button
              key={d.code}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(d.code)}
              className={cn(
                "rounded-2xl border bg-card/70 p-4 text-left shadow-sm transition-colors",
                active ? "border-primary ring-2 ring-primary/30" : "border-white/70 hover:border-primary/40"
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-primary">{d.code}</span>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">{aiReportGroupLabel(d.code)}</span>
              </div>
              <p className="font-display text-sm font-semibold text-foreground">{d.title}</p>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{d.purpose}</p>
            </button>
          );
        })}
      </div>

      {definition && (
        <SectionCard
          title={`Tạo báo cáo ${definition.code}`}
          description={`${definition.questions.length} câu hỏi cố định sẽ được AI trả lời trong file PDF.`}
        >
          <div className="grid gap-4 md:grid-cols-3">
            {definition.params.map((p) => (
              <ParamField
                key={p.key}
                param={p}
                value={values[p.key] ?? ""}
                useSample={useSample}
                products={products}
                onChange={(value) => setValues((current) => ({ ...current, [p.key]: value }))}
              />
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <div className="inline-flex items-center gap-2 text-sm text-foreground" data-demo-target="report-sample-toggle">
                <input
                  id="ai-use-sample"
                  type="checkbox"
                  className="h-4 w-4 accent-[var(--primary)]"
                  checked={useSample}
                  aria-describedby="ai-use-sample-help"
                  onChange={(e) => setUseSample(e.target.checked)}
                />
                <label htmlFor="ai-use-sample">Dùng dữ liệu mẫu</label>
                {!demo && (
                  <span id="ai-use-sample-help" className="text-xs text-muted-foreground">
                    (file có chữ DEMO, không phải số liệu của doanh nghiệp)
                  </span>
                )}
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs">
                <Globe2 className="h-3.5 w-3.5 text-muted-foreground" />
                <label htmlFor="ai-report-locale" className="font-medium text-foreground">Ngôn ngữ xuất:</label>
                <select
                  id="ai-report-locale"
                  aria-label="Ngôn ngữ xuất báo cáo"
                  className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  value={locale}
                  onChange={(e) => setLocale(e.target.value === "en" ? "en" : "vi")}
                >
                  <option value="vi">Tiếng Việt (VI)</option>
                  <option value="en">English (EN — cho buyer)</option>
                </select>
              </div>
            </div>
            <Button onClick={create} disabled={submitting} data-demo-target="report-create-btn">
              {submitting ? <Loader2 className="animate-spin" /> : <Sparkles />}
              Tạo báo cáo
            </Button>
          </div>
          {blocked && (
            <p role="alert" className="mt-3 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-foreground">
              {blocked}
            </p>
          )}
          <details className="mt-4 text-xs text-muted-foreground">
            <summary className="cursor-pointer select-none font-medium text-foreground">Các câu hỏi AI sẽ trả lời</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {definition.questions.map((q) => <li key={q.id}>{q.text}</li>)}
            </ol>
          </details>
        </SectionCard>
      )}

      <SectionCard
        title="Báo cáo đã tạo"
        description="Đánh giá do AI tạo, chưa được xác minh độc lập. Mọi con số trong PDF đều có trong file XLSX cùng tên."
        actions={
          <div className="flex items-center gap-1.5">
            {canCompare && (
              <Button size="sm" variant="outline" onClick={() => setCompareOpen(true)}>
                <GitCompareArrows className="h-3.5 w-3.5" /> So sánh 2 kỳ
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => void refresh()}>
              <RefreshCw /> Làm mới
            </Button>
          </div>
        }
        bodyClassName="p-0"
      >
        {actionError && <p role="alert" className="border-b border-border px-5 py-2 text-sm text-destructive">{actionError}</p>}
        {reports.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">Chưa có báo cáo nào. Chọn loại báo cáo ở trên và bấm “Tạo báo cáo”.</p>
        ) : (
          <div className="md:overflow-x-auto">
            <table className="block w-full text-sm md:table md:min-w-[760px]">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="px-5 py-2 font-medium">Báo cáo</th>
                  <th className="px-3 py-2 font-medium">Trạng thái</th>
                  <th className="px-3 py-2 font-medium">Tạo lúc</th>
                  <th className="px-3 py-2 font-medium">Tải về</th>
                  <th className="px-5 py-2 font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="block divide-y divide-border/60 md:table-row-group md:divide-y-0">
                {reports.map((r) => {
                  const status = STATUS[r.status] ?? STATUS.failed;
                  const running = !isTerminalAiReportStatus(r.status);
                  return (
                    <tr key={r.id} className="block space-y-2.5 px-4 py-4 align-top md:table-row md:space-y-0 md:border-b md:border-border/60 md:p-0 md:last:border-0">
                      <td className="block md:table-cell md:px-5 md:py-3">
                        <p className="font-medium text-foreground">
                          <span className="mr-1.5 font-mono text-xs text-primary">{r.code}</span>
                          {r.title}
                          {r.locale === "en" && (
                            <span className="ml-1.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">EN</span>
                          )}
                          {r.useSample && <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">DEMO</span>}
                        </p>
                        <p className="text-xs text-muted-foreground">{[r.periodLabel, r.subjectLabel].filter(Boolean).join(" · ") || "—"}</p>
                      </td>
                      <td className="block md:table-cell md:px-3 md:py-3">
                        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted-foreground md:hidden">Trạng thái</span>
                        <span className="inline-flex items-center gap-1.5">
                          {running && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                          <StatusPill label={status.label} tone={status.tone} />
                        </span>
                        {r.errorMessage && <p className="mt-1 max-w-xs text-xs text-muted-foreground">{r.errorMessage}</p>}
                        {r.status === "completed" && (r.removedAnswers ?? 0) > 0 && (
                          <p className="mt-1 max-w-xs rounded bg-warning/10 px-1.5 py-0.5 text-xs text-warning">
                            Có {r.removedAnswers} câu chưa tạo được nhận định tự động
                          </p>
                        )}
                      </td>
                      <td className="block text-xs text-muted-foreground md:table-cell md:px-3 md:py-3">
                        <span className="md:hidden">Tạo lúc </span>{formatDateTime(r.createdAt)}
                      </td>
                      <td className="block md:table-cell md:px-3 md:py-3">
                        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted-foreground md:hidden">Tải về</span>
                        <div className="flex flex-wrap gap-1.5">
                          {(r.hasXlsx || r.hasPdf) && (
                            <Button size="sm" onClick={() => setPreviewId(r.id)}>
                              <Eye /> Xem trước
                            </Button>
                          )}
                          {r.hasXlsx && (
                            <Button size="sm" variant="outline" disabled={downloading === `${r.id}:xlsx`} onClick={() => void download(r, "xlsx")}>
                              <FileSpreadsheet /> Tải XLSX
                            </Button>
                          )}
                          {r.hasPdf && (
                            <Button size="sm" variant="outline" disabled={downloading === `${r.id}:pdf`} onClick={() => void download(r, "pdf")}>
                              <FileText /> Tải PDF
                            </Button>
                          )}
                          {!r.hasXlsx && !r.hasPdf && <span className="text-xs text-muted-foreground">{running ? "Đang tạo…" : "—"}</span>}
                        </div>
                      </td>
                      <td className="block md:table-cell md:px-5 md:py-3">
                        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted-foreground md:hidden">Thao tác</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(r.status === "completed" || r.status === "partial") && (
                            <Button size="sm" variant="outline" onClick={() => setPreviewReport(r)}>
                              <Eye className="h-3.5 w-3.5" /> Xem nhanh
                            </Button>
                          )}
                          {(r.status === "completed" || r.status === "partial") && (
                            <Button size="sm" variant="outline" onClick={() => setShareReport(r)}>
                              <Share2 className="h-3.5 w-3.5" /> Chia sẻ
                            </Button>
                          )}
                          {r.status === "partial" && (
                            <Button size="sm" variant="secondary" onClick={() => void reassess(r)}>
                              Tạo lại đánh giá
                            </Button>
                          )}
                          {r.status === "completed" && (r.removedAnswers ?? 0) > 0 && (
                            <Button size="sm" variant="ghost" onClick={() => void reassess(r)}>
                              Tạo lại đánh giá
                            </Button>
                          )}
                          {r.status === "completed" && <ReviewControl report={r} onSaved={upsert} />}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <AiReportSchedulesPanel definitions={definitions} onTriggered={() => void refresh()} />

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Download className="h-3.5 w-3.5" /> Báo cáo không thay thế hồ sơ nộp cơ quan quản lý hay kết quả thẩm tra độc lập.
      </p>

      {scan && (
        <AiReportScanDialog
          key={scan.run}
          open
          report={scanReport}
          onOpenChange={(open) => { if (!open) setScan(null); }}
          onRetry={() => void create()}
          onPreview={(r) => {
            setScan(null);
            setPreviewId(r.id);
          }}
        />
      )}
      {previewId && (
        <AiReportPreviewDialog
          key={previewId}
          open
          report={previewDialogReport}
          onOpenChange={(open) => { if (!open) setPreviewId(null); }}
        />
      )}

      <AiReportPreviewDrawer
        report={previewReport}
        onClose={() => setPreviewReport(null)}
        onDownload={(rep, kind) => void download(rep, kind)}
      />

      <AiReportShareModal
        report={shareReport}
        onClose={() => setShareReport(null)}
      />

      <AiReportCompareModal
        open={compareOpen}
        reports={reports}
        onClose={() => setCompareOpen(false)}
      />
    </div>
  );
}
