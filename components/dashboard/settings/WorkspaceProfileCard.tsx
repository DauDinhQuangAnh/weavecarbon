"use client";

import React from "react";
import { CheckCircle2, FlaskConical, Layers, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useWorkspaceProfile } from "@/hooks/useWorkspaceProfile";
import {
  WORKSPACE_INDUSTRY_OPTIONS,
  WORKSPACE_MODE_META,
  WORKSPACE_PILOT_META,
  type WorkspaceCompanySeed,
  type WorkspaceIndustry,
  type WorkspaceMode,
  type WorkspacePilotFlags,
} from "@/lib/workspace/workspaceProfile";

const MODE_ORDER: WorkspaceMode[] = ["product_export", "industrial_mrv", "hybrid"];

export default function WorkspaceProfileCard({
  company,
  isDemo = false,
}: {
  company?: WorkspaceCompanySeed | null;
  isDemo?: boolean;
}) {
  const { profile, updateProfile } = useWorkspaceProfile(company, isDemo);

  const handleModeChange = (mode: WorkspaceMode) => {
    updateProfile((current) => ({ ...current, mode }));
    toast.success(`Đã chuyển sang chế độ: ${WORKSPACE_MODE_META[mode].title}`);
  };

  const handleIndustryChange = (industry: WorkspaceIndustry) => {
    updateProfile((current) => ({ ...current, industry }));
    const label = WORKSPACE_INDUSTRY_OPTIONS.find((item) => item.value === industry)?.label ?? industry;
    toast.success(`Đã cập nhật ngành hàng trọng tâm: ${label}`);
  };

  const handleTogglePilot = (key: keyof WorkspacePilotFlags) => {
    const nextValue = !profile.pilots[key];
    updateProfile((current) => ({
      ...current,
      pilots: {
        ...current.pilots,
        [key]: nextValue,
      },
    }));
    const meta = WORKSPACE_PILOT_META.find((item) => item.key === key);
    toast.success(
      `${nextValue ? "Đã bật" : "Đã ẩn"} module thí điểm: ${meta?.title ?? key}`
    );
  };

  return (
    <Card className="overflow-hidden border border-primary/25 border-l-4 border-l-primary">
      <CardHeader className="rounded-t-[inherit] border-b border-primary/15 bg-primary/[0.04] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg text-foreground">
              <SlidersHorizontal className="h-5 w-5 text-primary" />
              Hồ sơ không gian làm việc &amp; Module thí điểm (Pilot)
            </CardTitle>
            <CardDescription className="mt-1 text-muted-foreground">
              Chọn đúng chế độ vận hành để menu và màn hình luôn gọn gàng. Các phân hệ thí điểm (IoT, khí hậu, XNK chuyên sâu) được ẩn mặc định để tránh rối.
            </CardDescription>
          </div>
          <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
            {WORKSPACE_MODE_META[profile.mode].shortLabel}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 p-4 pt-5 sm:p-5">
        {/* 1. Workspace Mode */}
        <div className="space-y-2.5">
          <Label className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Layers className="h-4 w-4 text-primary" />
            1. Chế độ vận hành (Workspace Mode)
          </Label>
          <div className="grid gap-3 md:grid-cols-3">
            {MODE_ORDER.map((modeKey) => {
              const meta = WORKSPACE_MODE_META[modeKey];
              const active = profile.mode === modeKey;
              return (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => handleModeChange(modeKey)}
                  className={`flex flex-col justify-between rounded-xl border-2 p-3.5 text-left transition-all ${
                    active
                      ? "border-primary bg-primary/8 shadow-xs"
                      : "border-border bg-card hover:border-primary/40 hover:bg-muted/30"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">{meta.title}</span>
                      {active ? <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /> : null}
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">{meta.description}</p>
                  </div>
                  <p className="mt-2.5 border-t border-border/50 pt-2 text-[11px] font-medium text-primary/90">
                    {meta.audience}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Industry Sector */}
        <div className="grid gap-2 sm:max-w-md">
          <Label htmlFor="settings-workspace-industry" className="text-sm font-semibold text-foreground">
            2. Ngành hàng trọng tâm
          </Label>
          <select
            id="settings-workspace-industry"
            aria-label="Ngành hàng trọng tâm"
            value={profile.industry}
            onChange={(e) => handleIndustryChange(e.target.value as WorkspaceIndustry)}
            className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            {WORKSPACE_INDUSTRY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Pilot Feature Flags */}
        <div className="space-y-3 border-t border-border/70 pt-5">
          <div>
            <Label className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <FlaskConical className="h-4 w-4 text-amber-600" />
              3. Module thí điểm / Enterprise (Tắt mặc định)
            </Label>
            <p className="mt-1 text-xs text-muted-foreground">
              Các phân hệ này đã có nền tảng phần mềm Backend nhưng yêu cầu triển khai thí điểm thực tế (phần cứng, nguồn dữ liệu khí hậu, quy trình XNK/ETS riêng). Chỉ bật khi doanh nghiệp thực sự sử dụng.
            </p>
          </div>

          <div className="grid gap-2.5 md:grid-cols-2">
            {WORKSPACE_PILOT_META.map((pilot) => {
              const enabled = profile.pilots[pilot.key];
              return (
                <div
                  key={pilot.key}
                  className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    enabled
                      ? "border-primary/40 bg-primary/[0.04]"
                      : "border-border bg-muted/20"
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-foreground">{pilot.title}</span>
                      <Badge variant="outline" className="text-[10px] font-medium">
                        {pilot.badge}
                      </Badge>
                    </div>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {pilot.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={pilot.title}
                    onClick={() => handleTogglePilot(pilot.key)}
                    className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      enabled ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        enabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
