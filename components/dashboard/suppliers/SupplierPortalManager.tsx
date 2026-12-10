"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, Link2, Loader2, XCircle } from "lucide-react";
import SectionCard from "@/components/app/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isApiError } from "@/lib/apiClient";
import {
  supplierPortalApi,
  type SupplierPortalSubmission,
  type SupplierPortalToken,
} from "@/lib/waveCApi";

export default function SupplierPortalManager({ demo = false }: { demo?: boolean }) {
  const [tokens, setTokens] = useState<SupplierPortalToken[]>([]);
  const [submissions, setSubmissions] = useState<SupplierPortalSubmission[]>([]);
  const [supplierName, setSupplierName] = useState("");
  const [supplierEmail, setSupplierEmail] = useState("");
  const [materialSupplied, setMaterialSupplied] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [freshLink, setFreshLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (demo) return;
    try {
      const [t, s] = await Promise.all([
        supplierPortalApi.listTokens(),
        supplierPortalApi.listSubmissions(),
      ]);
      setTokens(t);
      setSubmissions(s);
    } catch {
      // Non-blocking
    }
  }, [demo]);

  useEffect(() => {
    void load();
  }, [load]);

  const createLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierName.trim()) {
      setError("Vui lòng nhập tên nhà cung cấp.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await supplierPortalApi.createToken({
        supplierName: supplierName.trim(),
        supplierEmail: supplierEmail.trim() || undefined,
        materialSupplied: materialSupplied.trim() || undefined,
        reportingPeriod: String(new Date().getFullYear()),
      });
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setFreshLink(`${origin}${created.portalPath ?? `/supplier-portal/${created.rawToken ?? ""}`}`);
      setSupplierName("");
      setSupplierEmail("");
      setMaterialSupplied("");
      await load();
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không tạo được Magic-Link.");
    } finally {
      setBusy(false);
    }
  };

  const review = async (id: string, decision: "approved" | "rejected") => {
    const reviewer = reviewerName.trim() || "ESG Reviewer";
    setBusy(true);
    setError(null);
    try {
      await supplierPortalApi.reviewSubmission(id, { decision, reviewedByName: reviewer });
      await load();
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không thể duyệt phản hồi.");
    } finally {
      setBusy(false);
    }
  };

  const copyUrl = async () => {
    if (!freshLink || typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(freshLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <SectionCard
      title="Cổng Magic-Link Nhà cung cấp (Không cần đăng nhập)"
      description="Tạo liên kết dùng 1 lần để nhà cung cấp nhập trực tiếp dữ liệu carbon Scope 3; quản trị viên duyệt để nâng mức chất lượng lên L4 cho BC-11."
    >
      <form onSubmit={(e) => void createLink(e)} className="grid gap-3 sm:grid-cols-4">
        <Input placeholder="Tên nhà cung cấp *" value={supplierName} onChange={(e) => setSupplierName(e.target.value)} />
        <Input placeholder="Email NCC (tùy chọn)" value={supplierEmail} onChange={(e) => setSupplierEmail(e.target.value)} />
        <Input placeholder="Vật liệu cung cấp" value={materialSupplied} onChange={(e) => setMaterialSupplied(e.target.value)} />
        <Button type="submit" size="sm" className="h-9" disabled={busy || demo}>
          {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Link2 className="mr-1.5 h-3.5 w-3.5" />}
          Tạo Magic-Link
        </Button>
      </form>

      {freshLink && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-xs">
          <Input readOnly value={freshLink} className="h-8 font-mono text-xs" />
          <Button size="sm" variant="outline" onClick={() => void copyUrl()}>
            {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Đã chép" : "Sao chép"}
          </Button>
        </div>
      )}

      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}

      {submissions.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Phản hồi chờ duyệt ({submissions.length})
            </h3>
            <Input
              placeholder="Tên người duyệt (mặc định ESG Reviewer)"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              className="h-8 max-w-xs text-xs"
            />
          </div>
          {submissions.map((s) => (
            <div key={s.id} className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-3 text-xs sm:flex-row sm:items-center">
              <div>
                <p className="font-semibold text-foreground">
                  {s.supplierName} · <span className="font-mono text-primary">{s.qualityLevel}</span> · {s.status}
                </p>
                <p className="text-muted-foreground">
                  Người gửi: {s.submittedByName} · EF: {s.emissionFactorKgCo2ePerKg ?? "—"} kgCO₂e/kg · Tái chế: {s.recycledContentPct ?? "—"}%
                </p>
              </div>
              {s.status === "pending_review" && (
                <div className="flex items-center gap-1.5">
                  <Button size="sm" onClick={() => void review(s.id, "approved")}>
                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Duyệt (L4)
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => void review(s.id, "rejected")}>
                    <XCircle className="mr-1 h-3.5 w-3.5 text-destructive" /> Từ chối
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tokens.length > 0 && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          Tổng liên kết đã phát hành: {tokens.length} (đã gửi dữ liệu: {tokens.filter((t) => Boolean(t.usedAt)).length}).
        </p>
      )}
    </SectionCard>
  );
}
