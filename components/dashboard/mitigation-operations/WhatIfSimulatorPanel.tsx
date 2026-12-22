"use client";

import { usePermissions } from "@/hooks/usePermissions";
import { useAuth } from "@/contexts/AuthContext";
import React, { useCallback, useEffect, useState } from "react";
import { BookmarkPlus, Info, Loader2, RotateCcw, Sliders } from "lucide-react";
import SectionCard from "@/components/app/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isApiError } from "@/lib/apiClient";
import { mitigationOperationsApi, type MitigationInitiative } from "@/lib/mitigationOperationsApi";
import { simulationsApi, type WhatIfLevers, type WhatIfSimulationResult } from "@/lib/waveCApi";

const INITIAL_LEVERS: WhatIfLevers = {
  solarElectricitySharePct: 30,
  recycledFiberSharePct: 25,
  seaRailShiftPct: 20,
  biomassBoilerShiftPct: 15,
};

const SLIDERS: Array<{ key: keyof WhatIfLevers; label: string; help: string }> = [
  { key: "solarElectricitySharePct", label: "Điện mặt trời áp mái / PPA (%)", help: "Thay thế điện lưới Scope 2" },
  { key: "recycledFiberSharePct", label: "Tỷ lệ sợi tái chế (%)", help: "Giảm cường độ nguyên liệu PCF" },
  { key: "seaRailShiftPct", label: "Chuyển dịch vận tải đường biển/sắt (%)", help: "Giảm phát thải vận chuyển lô hàng" },
  { key: "biomassBoilerShiftPct", label: "Chuyển nồi hơi sang sinh khối (%)", help: "Giảm nhiên liệu hóa thạch Scope 1" },
];

export default function WhatIfSimulatorPanel() {
  const { isRoot, canMutate } = usePermissions();
  const { isDemoSession } = useAuth();
  const writable = isRoot && canMutate && !isDemoSession;
  const [initiatives, setInitiatives] = useState<MitigationInitiative[]>([]);
  const [initiativeId, setInitiativeId] = useState("");
  const loadInitiatives = useCallback(async () => {
    if (!writable) return;
    try {
      const rows = await mitigationOperationsApi.initiatives();
      const latest = new Map<string, MitigationInitiative>();
      for (const row of rows) {
        if ((latest.get(row.initiativeReference)?.revision ?? 0) < row.revision) latest.set(row.initiativeReference, row);
      }
      setInitiatives([...latest.values()].filter(i => !["completed", "cancelled"].includes(i.lifecycleStatus)));
    } catch { setError("Không tải được sáng kiến giảm phát thải."); }
  }, [writable]);
  useEffect(() => { void loadInitiatives(); }, [loadInitiatives]);
  const [levers, setLevers] = useState<WhatIfLevers>(INITIAL_LEVERS);
  const [name, setName] = useState("Kịch bản giảm phát thải 2027");
  const [result, setResult] = useState<WhatIfSimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scenarioRef, setScenarioRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (nextLevers: WhatIfLevers) => {
    setLoading(true);
    setError(null);
    try {
      const data = await simulationsApi.runWhatIf({ levers: nextLevers });
      setResult(data);
    } catch (e) {
      setError(isApiError(e) ? e.message : "Không thể chạy mô phỏng What-If.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void run(levers);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [levers, run]);

  const saveScenario = async () => {
    if (!writable || !initiativeId) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await simulationsApi.runWhatIf({ name: name.trim() || "Kịch bản What-If", save: true, levers });
      setResult(saved);
      if (saved.saved?.id) {
        const promoted = await simulationsApi.saveAsScenario(saved.saved.id, initiativeId);
        window.dispatchEvent(new Event("mitigation:scenario-saved"));
        setScenarioRef(promoted.scenarioReference);
      }
    } catch (e) {
      setError(isApiError(e) ? e.message : "Không lưu được kịch bản giả định.");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setScenarioRef(null);
    setLevers({ solarElectricitySharePct: 0, recycledFiberSharePct: 0, seaRailShiftPct: 0, biomassBoilerShiftPct: 0 });
  };

  return (
    <SectionCard
      title="Mô phỏng giảm phát thải tương tác (What-If Simulator)"
      description="Kéo 4 đòn bẩy khử carbon để ước tính nhanh tác động lên tổng phát thải, PCF sản phẩm, vị thế hạn ngạch (BC-06) và mục tiêu (BC-07)."
      actions={
        <Button size="sm" variant="ghost" onClick={reset}>
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Đặt về 0%
        </Button>
      }
    >
      <div className="mb-4 flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <span>
          <strong>Mô phỏng giả định (Hypothetical):</strong> Mọi con số ở đây chỉ phục vụ hoạch định kịch bản, tuyệt đối không làm thay đổi số liệu kiểm kê KNK chính thức.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2" data-demo-target="whatif-panel">
        <div className="space-y-4">
          {SLIDERS.map((s) => (
            <div key={s.key} className="space-y-1.5 rounded-xl border border-border bg-card/50 p-3">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor={`whatif-${s.key}`} className="font-medium text-foreground">
                  <Sliders className="mr-1 inline h-3.5 w-3.5 text-primary" /> {s.label}
                </label>
                <span className="font-mono text-sm font-bold text-primary">{levers[s.key]}%</span>
              </div>
              <input
                id={`whatif-${s.key}`}
                type="range"
                min={0}
                max={100}
                step={5}
                value={levers[s.key]}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setScenarioRef(null);
                  setLevers((prev) => ({ ...prev, [s.key]: value }));
                }}
                className="w-full accent-[var(--primary)]"
              />
              <p className="text-[11px] text-muted-foreground">{s.help}</p>
            </div>
          ))}
        </div>

        <div className="space-y-4" data-demo-target="whatif-results">
          {loading && !result ? (
            <div className="flex items-center justify-center py-16 text-xs text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Đang tính mô phỏng…
            </div>
          ) : result ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-card p-3.5">
                  <p className="text-xs text-muted-foreground">Tổng phát thải cơ sở → Dự phóng</p>
                  <p className="mt-1 font-display text-lg font-bold text-foreground">
                    {result.baseline.totalTco2e.toLocaleString("vi-VN")} →{" "}
                    <span className="text-primary">{result.projected.totalTco2e.toLocaleString("vi-VN")}</span>{" "}
                    <span className="text-xs font-normal text-muted-foreground">tCO₂e</span>
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-primary">
                    Giảm {result.projected.reductionTco2e.toLocaleString("vi-VN")} tCO₂e (-{result.projected.reductionPct}%)
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-3.5">
                  <p className="text-xs text-muted-foreground">PCF ước tính (BC-04)</p>
                  <p className="mt-1 font-display text-lg font-bold text-foreground">
                    {result.baseline.pcfKgPerUnit} → <span className="text-primary">{result.projected.pcfKgPerUnit}</span>{" "}
                    <span className="text-xs font-normal text-muted-foreground">kgCO₂e/sp</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Hạn ngạch BC-06:{" "}
                    <strong className={result.projected.quotaStatus === "surplus" ? "text-primary" : "text-warning"}>
                      {result.projected.quotaStatus === "surplus" ? "Dư hạn ngạch" : "Thiếu hạn ngạch"} ({result.projected.quotaDeltaTco2e} tCO₂e)
                    </strong>
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-3.5 text-xs space-y-2">
                <p className="font-semibold text-foreground">Phân rã lượng giảm theo đòn bẩy (tCO₂e)</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>Điện mặt trời: <strong>-{result.projected.breakdown.solarSavedTco2e}</strong></div>
                  <div>Sợi tái chế: <strong>-{result.projected.breakdown.recycledFiberSavedTco2e}</strong></div>
                  <div>Vận tải biển/sắt: <strong>-{result.projected.breakdown.seaRailSavedTco2e}</strong></div>
                  <div>Nồi hơi sinh khối: <strong>-{result.projected.breakdown.biomassSavedTco2e}</strong></div>
                </div>
                <p className="pt-1 text-muted-foreground">
                  Mục tiêu BC-07:{" "}
                  {result.projected.targetAchieved
                    ? "Đã đạt mục tiêu giảm phát thải đề ra."
                    : `Còn thiếu ${result.projected.targetRemainingTco2e} tCO₂e so với mục tiêu.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
                <p className="w-full text-xs">Mô phỏng dùng số liệu cơ sở mẫu. Kịch bản kế thừa kỳ kế hoạch và chứng từ đã khóa của sáng kiến.</p>
                <select aria-label="Sáng kiến giảm phát thải" className="w-full rounded border bg-background p-2 text-xs"
                  value={initiativeId} disabled={!writable || saving}
                  onChange={(e) => { setInitiativeId(e.target.value); setScenarioRef(null); }}>
                  <option value="">Chọn sáng kiến giảm phát thải</option>
                  {initiatives.map(i => <option key={i.id} value={i.id}>{i.initiativeReference} · {i.title}</option>)}
                </select>
                <Button size="sm" variant="outline" disabled={!writable || saving} onClick={() => void loadInitiatives()}>Tải lại sáng kiến</Button>
                <Input
                  aria-label="Tên kịch bản giả định"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setScenarioRef(null); }}
                  className="h-8 flex-1 text-xs"
                />
                <Button size="sm" disabled={!writable || !initiativeId || saving || loading || !!scenarioRef} onClick={() => void saveScenario()}>
                  {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <BookmarkPlus className="mr-1.5 h-3.5 w-3.5" />}
                  Lưu kịch bản (KB)
                </Button>
              </div>
              {scenarioRef && (
                <p className="text-xs font-medium text-primary">
                  Đã lưu kịch bản giả định mã <span className="font-mono">{scenarioRef}</span>.
                </p>
              )}
            </>
          ) : null}

          {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        </div>
      </div>
    </SectionCard>
  );
}
