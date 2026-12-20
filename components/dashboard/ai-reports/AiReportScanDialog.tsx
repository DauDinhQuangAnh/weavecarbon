"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, Loader2, ScanSearch, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { AiReport } from "@/lib/aiReportsApi";
import { INITIAL_SCAN, SCAN_MIN_STEP_MS, SCAN_STEPS, nextVisibleStep, scanTarget, type ScanProgress } from "@/lib/aiReportScan";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  /** null khi yêu cầu tạo còn đang gửi lên máy chủ. */
  report: AiReport | null;
  onOpenChange: (open: boolean) => void;
  onRetry: () => void;
  onPreview: (report: AiReport) => void;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type StepState = "done" | "running" | "failed" | "pending";

const stepState = (index: number, p: ScanProgress): StepState => {
  if (p.failedAt === index) return "failed";
  if (index < p.done) return "done";
  if (p.running === index) return "running";
  return "pending";
};

/**
 * Hộp thoại "Đang tạo báo cáo": 6 bước quét, tiến độ bám đúng trạng thái thật của báo cáo.
 * Mỗi lần tạo mới, phía cha gắn `key` khác để hộp thoại bắt đầu lại từ bước 1.
 */
export default function AiReportScanDialog({ open, report, onOpenChange, onRetry, onPreview }: Props) {
  const [reduced] = useState(prefersReducedMotion);
  const [progress, setProgress] = useState<ScanProgress>(INITIAL_SCAN);
  const previewed = useRef<string | null>(null);
  const status = report?.status ?? "submitting";

  const target = useMemo(() => scanTarget(status, progress), [status, progress]);

  useEffect(() => {
    if (!open) return;
    const next = nextVisibleStep(progress, target, Number.POSITIVE_INFINITY);
    if (next === progress) return;
    const immediate = reduced || (target.failedAt !== null && target.done <= progress.done) || progress.done >= target.done;
    const timer = window.setTimeout(() => setProgress((p) => nextVisibleStep(p, target, Number.POSITIVE_INFINITY)), immediate ? 0 : SCAN_MIN_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [open, progress, target, reduced]);

  const finished = progress.done === SCAN_STEPS.length && report?.status === "completed";
  const partial = report?.status === "partial" && progress.failedAt !== null;
  const failed = report?.status === "failed" && progress.failedAt !== null;

  useEffect(() => {
    if (!open || !report || !(finished || partial) || previewed.current === report.id) return;
    previewed.current = report.id;
    const timer = window.setTimeout(() => onPreview(report), reduced ? 0 : 450);
    return () => window.clearTimeout(timer);
  }, [open, report, finished, partial, reduced, onPreview]);

  const detailFor = (index: number, state: StepState) => {
    const id = SCAN_STEPS[index].id;
    if (state === "done" && id === "collect" && report?.scan) return `${report.scan.dataRows} dòng dữ liệu trong ${report.scan.sheets} bảng`;
    if (state === "done" && id === "guard" && report?.checks) {
      const c = report.checks;
      return `${c.pass} đạt · ${c.warning} cần rà soát · ${c.blocker} chặn`;
    }
    return SCAN_STEPS[index].hint;
  };

  const title = finished ? "Đã tạo xong báo cáo" : failed ? "Chưa tạo được báo cáo" : "Đang tạo báo cáo";
  const pct = Math.round((progress.done / SCAN_STEPS.length) * 100);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanSearch className="h-5 w-5 text-primary" aria-hidden />
            {title}
          </DialogTitle>
          <DialogDescription>
            {report ? `${report.code} · ${report.title}` : "Đang gửi yêu cầu…"}
            {report?.periodLabel ? ` · ${report.periodLabel}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
          <motion.div
            className={cn("h-full rounded-full", failed || partial ? "bg-amber-500" : "bg-primary")}
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={reduced ? { duration: 0 } : { duration: 0.3, ease: "easeOut" }}
          />
        </div>

        <ol aria-label="Các bước quét dữ liệu" className="space-y-2.5" data-demo-target="report-scan-steps">
          {SCAN_STEPS.map((step, index) => {
            const state = stepState(index, progress);
            return (
              <motion.li
                key={step.id}
                data-state={state}
                aria-busy={state === "running" ? true : undefined}
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors",
                  state === "done" && "border-emerald-200 bg-emerald-50/70",
                  state === "running" && "border-primary/40 bg-primary/5",
                  state === "failed" && "border-rose-200 bg-rose-50",
                  state === "pending" && "border-border bg-background/60 opacity-70",
                )}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduced ? { duration: 0 } : { duration: 0.2, delay: index * 0.04 }}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                    state === "done" && "border-emerald-500 bg-emerald-500 text-white",
                    state === "running" && "border-primary bg-primary text-primary-foreground",
                    state === "failed" && "border-rose-500 bg-rose-500 text-white",
                    state === "pending" && "border-border text-muted-foreground",
                  )}
                  aria-hidden
                >
                  {state === "done" ? <Check className="h-4 w-4" />
                    : state === "failed" ? <X className="h-4 w-4" />
                    : state === "running" ? (reduced ? index + 1 : <Loader2 className="h-4 w-4 animate-spin" />)
                    : index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{step.label}</span>
                  <span className="block text-xs text-muted-foreground">{detailFor(index, state)}</span>
                </span>
              </motion.li>
            );
          })}
        </ol>

        {(failed || partial) && report?.errorMessage ? (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {report.errorMessage}
          </p>
        ) : null}

        <DialogFooter className="gap-2 sm:gap-2">
          {failed ? <Button variant="outline" onClick={onRetry}>Thử lại</Button> : null}
          {(finished || partial) && report ? (
            <Button onClick={() => onPreview(report)}>Xem trước báo cáo</Button>
          ) : (
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {failed ? "Đóng" : "Chạy nền, đóng cửa sổ"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
