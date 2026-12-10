"use client";

import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Link2, Loader2, Lock, Share2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { aiReportSharesApi, type AiReport, type AiReportShare } from "@/lib/aiReportsApi";
import { isApiError } from "@/lib/apiClient";

interface AiReportShareModalProps {
  report: AiReport | null;
  onClose: () => void;
}

export default function AiReportShareModal({ report, onClose }: AiReportShareModalProps) {
  const [shares, setShares] = useState<AiReportShare[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientType, setRecipientType] = useState<"buyer" | "verifier" | "partner">("buyer");
  const [pin, setPin] = useState("");
  const [expiresInDays, setExpiresInDays] = useState("14");
  const [maxDownloads, setMaxDownloads] = useState("");
  const [watermarkText, setWatermarkText] = useState("");
  const [freshUrl, setFreshUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadShares = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      setShares(await aiReportSharesApi.list(id));
    } catch (e) {
      setError(isApiError(e) ? e.message : "Không thể tải danh sách chia sẻ.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!report) return;
    setFreshUrl(null);
    setCopied(false);
    void loadShares(report.id);
  }, [report, loadShares]);

  if (!report) return null;

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim()) {
      setError("Vui lòng nhập tên bên nhận.");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const created = await aiReportSharesApi.create(report.id, {
        recipientName: recipientName.trim(),
        recipientEmail: recipientEmail.trim() || undefined,
        recipientType,
        pin: pin.trim() || undefined,
        expiresInDays: Number(expiresInDays) || 14,
        maxDownloads: maxDownloads.trim() ? Number(maxDownloads) : null,
        watermarkText: watermarkText.trim() || undefined,
      });
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setFreshUrl(`${origin}${created.sharePath ?? `/share/ai-report/${created.token ?? ""}`}`);
      setRecipientName("");
      setRecipientEmail("");
      setPin("");
      setWatermarkText("");
      await loadShares(report.id);
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không tạo được liên kết chia sẻ.");
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (shareId: string) => {
    setError(null);
    try {
      await aiReportSharesApi.revoke(report.id, shareId);
      await loadShares(report.id);
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không thu hồi được liên kết.");
    }
  };

  const copyLink = async () => {
    if (!freshUrl || typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(freshUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Chia sẻ báo cáo ${report.code}`}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-background shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-primary" />
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">
                Chia sẻ kiểm soát — {report.code}
              </h2>
              <p className="text-xs text-muted-foreground">
                Tạo link có hạn dùng, PIN tùy chọn, PDF đóng dấu watermark và nhật ký tải về.
              </p>
            </div>
          </div>
          <Button size="icon" variant="ghost" aria-label="Đóng chia sẻ" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {freshUrl && (
            <div className="rounded-xl border border-primary/40 bg-primary/5 p-3.5 text-xs">
              <p className="font-semibold text-primary">Đã tạo liên kết chia sẻ (chỉ hiển thị token 1 lần):</p>
              <div className="mt-2 flex items-center gap-2">
                <Input readOnly value={freshUrl} className="h-8 font-mono text-xs" />
                <Button size="sm" variant="outline" onClick={() => void copyLink()}>
                  {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Đã chép" : "Sao chép"}
                </Button>
              </div>
            </div>
          )}

          <form onSubmit={(e) => void create(e)} className="grid gap-3 rounded-xl border border-border bg-card/60 p-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="share-recipient-name" className="text-xs font-medium">Bên nhận *</label>
              <Input id="share-recipient-name" placeholder="VD: H&M Buyer / TÜV Rheinland" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label htmlFor="share-recipient-type" className="text-xs font-medium">Loại bên nhận</label>
              <select
                id="share-recipient-type"
                className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                value={recipientType}
                onChange={(e) => setRecipientType(e.target.value as "buyer" | "verifier" | "partner")}
              >
                <option value="buyer">Buyer (khách hàng)</option>
                <option value="verifier">Bên xác minh / thẩm tra</option>
                <option value="partner">Đối tác nội bộ / ngân hàng</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="share-email" className="text-xs font-medium">Email bên nhận (tùy chọn)</label>
              <Input id="share-email" type="email" placeholder="buyer@example.com" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label htmlFor="share-pin" className="text-xs font-medium">Mã PIN (4–20 ký tự, tùy chọn)</label>
              <Input id="share-pin" placeholder="Bỏ trống nếu không cần PIN" value={pin} onChange={(e) => setPin(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label htmlFor="share-days" className="text-xs font-medium">Hết hạn sau (ngày)</label>
              <Input id="share-days" type="number" min={1} max={90} value={expiresInDays} onChange={(e) => setExpiresInDays(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label htmlFor="share-max-dl" className="text-xs font-medium">Giới hạn lượt tải (tùy chọn)</label>
              <Input id="share-max-dl" type="number" min={1} max={1000} placeholder="Không giới hạn" value={maxDownloads} onChange={(e) => setMaxDownloads(e.target.value)} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="share-wm" className="text-xs font-medium">Chữ watermark trên PDF (tùy chọn)</label>
              <Input id="share-wm" placeholder="Mặc định: CONFIDENTIAL — Tên bên nhận" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} />
            </div>
            <div className="flex justify-end sm:col-span-2">
              <Button size="sm" type="submit" disabled={creating}>
                {creating ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Link2 className="mr-1.5 h-3.5 w-3.5" />}
                Tạo liên kết chia sẻ
              </Button>
            </div>
          </form>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
              {error}
            </p>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Liên kết đã cấp ({shares.length})
            </h3>
            {loading ? (
              <p className="text-xs text-muted-foreground">Đang tải…</p>
            ) : shares.length === 0 ? (
              <p className="text-xs text-muted-foreground">Chưa có liên kết chia sẻ nào.</p>
            ) : (
              <div className="space-y-2">
                {shares.map((s) => {
                  const revoked = Boolean(s.revokedAt);
                  return (
                    <div key={s.id} className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3 text-xs sm:flex-row sm:items-center">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-foreground">{s.recipientName}</span>
                          <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] uppercase">{s.recipientType}</span>
                          {s.hasPin && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                              <Lock className="h-2.5 w-2.5" /> PIN
                            </span>
                          )}
                          {revoked && (
                            <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] text-destructive">Đã thu hồi</span>
                          )}
                        </div>
                        <p className="text-muted-foreground">
                          Xem: {s.viewCount} · Tải: {s.downloadCount}
                          {s.maxDownloads ? `/${s.maxDownloads}` : ""} · Hết hạn: {new Date(s.expiresAt).toLocaleDateString("vi-VN")}
                        </p>
                      </div>
                      {!revoked && (
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => void revoke(s.id)}>
                          <Trash2 className="mr-1 h-3.5 w-3.5" /> Thu hồi
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
