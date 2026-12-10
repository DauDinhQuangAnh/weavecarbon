"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDownRight, ArrowUpRight, GitCompareArrows, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { aiReportsApi, type AiReport, type AiReportComparison } from "@/lib/aiReportsApi";
import { isApiError } from "@/lib/apiClient";

interface AiReportCompareModalProps {
  open: boolean;
  reports: AiReport[];
  onClose: () => void;
}

const fmt = (v: number | null | undefined) =>
  v === null || v === undefined || !Number.isFinite(v) ? "—" : v.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

export default function AiReportCompareModal({ open, reports, onClose }: AiReportCompareModalProps) {
  const comparableGroups = useMemo(() => {
    const byCode = new Map<string, AiReport[]>();
    for (const r of reports) {
      if (r.status !== "completed" && r.status !== "partial") continue;
      const list = byCode.get(r.code) ?? [];
      list.push(r);
      byCode.set(r.code, list);
    }
    return [...byCode.entries()].filter(([, list]) => list.length >= 2);
  }, [reports]);

  const [selectedCode, setSelectedCode] = useState<string>("");
  const [baseId, setBaseId] = useState<string>("");
  const [targetId, setTargetId] = useState<string>("");
  const [result, setResult] = useState<AiReportComparison | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || comparableGroups.length === 0) return;
    const [firstCode, list] = comparableGroups[0];
    setSelectedCode(firstCode);
    setTargetId(list[0].id);
    setBaseId(list[1].id);
    setResult(null);
    setError(null);
  }, [open, comparableGroups]);

  const options = useMemo(
    () => comparableGroups.find(([c]) => c === selectedCode)?.[1] ?? [],
    [comparableGroups, selectedCode]
  );

  const runCompare = async () => {
    if (!baseId || !targetId || baseId === targetId) {
      setError("Vui lòng chọn 2 kỳ khác nhau để so sánh.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setResult(await aiReportsApi.compare(baseId, targetId));
    } catch (e) {
      setError(isApiError(e) ? e.message : "Không thể so sánh 2 báo cáo.");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="So sánh 2 kỳ báo cáo AI"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl border border-border bg-background shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-primary" />
            <h2 className="font-display text-base font-semibold text-foreground">So sánh 2 kỳ báo cáo</h2>
          </div>
          <Button size="icon" variant="ghost" aria-label="Đóng so sánh" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {comparableGroups.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Cần ít nhất 2 báo cáo đã hoàn tất cùng mã loại (ví dụ 2 kỳ BC-01) để so sánh.
            </p>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label htmlFor="cmp-code" className="text-xs font-medium">Loại báo cáo</label>
                  <select
                    id="cmp-code"
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                    value={selectedCode}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSelectedCode(next);
                      const list = comparableGroups.find(([c]) => c === next)?.[1] ?? [];
                      if (list.length >= 2) {
                        setTargetId(list[0].id);
                        setBaseId(list[1].id);
                      }
                      setResult(null);
                    }}
                  >
                    {comparableGroups.map(([code, list]) => (
                      <option key={code} value={code}>
                        {code} ({list.length} bản)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="cmp-base" className="text-xs font-medium">Kỳ gốc (Base)</label>
                  <select
                    id="cmp-base"
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                    value={baseId}
                    onChange={(e) => setBaseId(e.target.value)}
                  >
                    {options.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.periodLabel || r.createdAt.slice(0, 10)} ({r.locale?.toUpperCase() || "VI"})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="cmp-target" className="text-xs font-medium">Kỳ đối chiếu (Target)</label>
                  <select
                    id="cmp-target"
                    className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                  >
                    {options.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.periodLabel || r.createdAt.slice(0, 10)} ({r.locale?.toUpperCase() || "VI"})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <Button size="sm" onClick={() => void runCompare()} disabled={loading}>
                  {loading ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <GitCompareArrows className="mr-1.5 h-3.5 w-3.5" />}
                  So sánh ngay
                </Button>
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                  {error}
                </p>
              )}

              {result && (
                <div className="space-y-4">
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full text-sm">
                      <thead className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2">Chỉ số KPI</th>
                          <th className="px-3 py-2 text-right">{result.base.periodLabel || "Kỳ gốc"}</th>
                          <th className="px-3 py-2 text-right">{result.target.periodLabel || "Kỳ mới"}</th>
                          <th className="px-3 py-2 text-right">Chênh lệch</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {result.kpiDiffs.map((k) => (
                          <tr key={k.id}>
                            <td className="px-3 py-2">
                              <span className="font-medium text-foreground">{k.label}</span>
                              {k.unit && <span className="ml-1 text-xs text-muted-foreground">({k.unit})</span>}
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-xs">{fmt(k.baseValue)}</td>
                            <td className="px-3 py-2 text-right font-mono text-xs">{fmt(k.targetValue)}</td>
                            <td className="px-3 py-2 text-right font-mono text-xs">
                              {k.delta !== null ? (
                                <span className={k.delta > 0 ? "text-warning" : k.delta < 0 ? "text-primary" : "text-muted-foreground"}>
                                  {k.delta > 0 ? <ArrowUpRight className="mr-0.5 inline h-3 w-3" /> : k.delta < 0 ? <ArrowDownRight className="mr-0.5 inline h-3 w-3" /> : null}
                                  {k.delta > 0 ? "+" : ""}
                                  {fmt(k.delta)}
                                  {k.deltaPct !== null ? ` (${k.deltaPct > 0 ? "+" : ""}${k.deltaPct}%)` : ""}
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-border bg-card p-3.5 text-xs">
                      <p className="font-semibold text-primary">Khoảng trống đã khắc phục ({result.gapsResolved.length})</p>
                      {result.gapsResolved.length === 0 ? (
                        <p className="mt-1 text-muted-foreground">Không có thay đổi.</p>
                      ) : (
                        <ul className="mt-1.5 space-y-1">
                          {result.gapsResolved.map((g, i) => (
                            <li key={i}>• {g.group} ({g.risk})</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="rounded-xl border border-border bg-card p-3.5 text-xs">
                      <p className="font-semibold text-warning">Khoảng trống mới phát sinh ({result.gapsAdded.length})</p>
                      {result.gapsAdded.length === 0 ? (
                        <p className="mt-1 text-muted-foreground">Không phát sinh mới.</p>
                      ) : (
                        <ul className="mt-1.5 space-y-1">
                          {result.gapsAdded.map((g, i) => (
                            <li key={i}>• {g.group} ({g.risk})</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
