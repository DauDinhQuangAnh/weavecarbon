"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Globe2, Leaf, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isApiError } from "@/lib/apiClient";
import { supplierPortalApi } from "@/lib/waveCApi";

export default function PublicSupplierPortalPage() {
  const params = useParams<{ token: string }>();
  const token = String(params?.token || "");
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const [info, setInfo] = useState<{ supplierName: string; materialSupplied: string | null; reportingPeriod: string; expiresAt: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [submittedByName, setSubmittedByName] = useState("");
  const [submittedByEmail, setSubmittedByEmail] = useState("");
  const [ef, setEf] = useState("");
  const [totalTco2e, setTotalTco2e] = useState("");
  const [electricityKwh, setElectricityKwh] = useState("");
  const [recycledPct, setRecycledPct] = useState("");
  const [methodologyNote, setMethodologyNote] = useState("");

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    supplierPortalApi
      .publicGet(token)
      .then(setInfo)
      .catch((e) => setError(isApiError(e) ? e.message : "Liên kết không hợp lệ hoặc đã sử dụng."))
      .finally(() => setLoading(false));
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await supplierPortalApi.publicSubmit(token, {
        submittedByName,
        submittedByEmail: submittedByEmail || undefined,
        emissionFactorKgCo2ePerKg: ef || undefined,
        totalEmissionsTco2e: totalTco2e || undefined,
        electricityKwh: electricityKwh || undefined,
        recycledContentPct: recycledPct || undefined,
        methodologyNote: methodologyNote || undefined,
      });
      setDone(true);
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không thể gửi dữ liệu.");
    } finally {
      setSubmitting(false);
    }
  };

  const en = lang === "en";

  return (
    <div className="min-h-screen bg-muted/30 px-4 py-8">
      <div className="mx-auto max-w-xl space-y-5">
        <header className="flex items-center justify-between rounded-2xl border border-border bg-background px-5 py-4 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Leaf className="h-4 w-4" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold">WeaveCarbon Supplier Portal</p>
              <p className="text-[11px] text-muted-foreground">
                {en ? "Scope 3 Primary Data Submission (No Login Required)" : "Cổng gửi dữ liệu carbon Scope 3 (Không cần đăng nhập)"}
              </p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={() => setLang(en ? "vi" : "en")}>
            <Globe2 className="mr-1 h-3.5 w-3.5" /> {en ? "VI" : "EN"}
          </Button>
        </header>

        {loading && (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-background py-16 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
          </div>
        )}

        {error && !loading && (
          <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
            {error}
          </div>
        )}

        {done && (
          <div className="rounded-2xl border border-primary/30 bg-background p-6 text-center shadow-sm">
            <CheckCircle2 className="mx-auto h-10 w-10 text-primary" />
            <h1 className="mt-3 font-display text-lg font-semibold">
              {en ? "Submission Received" : "Đã ghi nhận dữ liệu thành công"}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {en
                ? "Your primary carbon data is now queued for ESG review. Thank you for collaborating."
                : "Dữ liệu của Quý nhà cung cấp đã được chuyển vào hàng chờ đối chiếu của doanh nghiệp."}
            </p>
          </div>
        )}

        {!loading && !done && info && (
          <form onSubmit={(e) => void submit(e)} className="space-y-4 rounded-2xl border border-border bg-background p-6 shadow-sm">
            <div>
              <h1 className="font-display text-lg font-bold text-foreground">{info.supplierName}</h1>
              <p className="text-xs text-muted-foreground">
                {en ? "Material:" : "Vật liệu:"} {info.materialSupplied || "—"} · {en ? "Period:" : "Kỳ:"} {info.reportingPeriod}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium">{en ? "Your full name *" : "Họ tên người cung cấp *"}</label>
                <Input required value={submittedByName} onChange={(e) => setSubmittedByName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{en ? "Work email" : "Email công việc"}</label>
                <Input type="email" value={submittedByEmail} onChange={(e) => setSubmittedByEmail(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{en ? "Emission factor (kgCO₂e / kg)" : "Hệ số phát thải (kgCO₂e / kg)"}</label>
                <Input type="number" step="0.001" min="0" value={ef} onChange={(e) => setEf(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{en ? "Total emissions (tCO₂e)" : "Tổng phát thải (tCO₂e)"}</label>
                <Input type="number" step="0.01" min="0" value={totalTco2e} onChange={(e) => setTotalTco2e(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{en ? "Electricity consumed (kWh)" : "Điện năng tiêu thụ (kWh)"}</label>
                <Input type="number" step="1" min="0" value={electricityKwh} onChange={(e) => setElectricityKwh(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{en ? "Recycled content (%)" : "Tỷ lệ nguyên liệu tái chế (%)"}</label>
                <Input type="number" step="0.1" min="0" max="100" value={recycledPct} onChange={(e) => setRecycledPct(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">{en ? "Methodology / boundary note" : "Ghi chú phương pháp tính / chứng chỉ"}</label>
              <textarea
                rows={3}
                value={methodologyNote}
                onChange={(e) => setMethodologyNote(e.target.value)}
                className="w-full rounded-md border border-input bg-background p-2.5 text-xs"
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              {en ? "Submit Primary Carbon Data" : "Gửi dữ liệu phát thải"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
