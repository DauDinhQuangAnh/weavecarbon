"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle } from
"@/components/ui/card";
import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import BusinessTypeSelector from "./BusinessTypeSelector";
import TargetMarketSelector from "./TargetMarketSelector";
import PlanInfo from "./PlanInfo";
import { useTranslations } from "next-intl";
import {
  WORKSPACE_INDUSTRY_OPTIONS,
  WORKSPACE_MODE_META,
  type WorkspaceIndustry,
  type WorkspaceMode,
} from "@/lib/workspace/workspaceProfile";

interface OnboardingFormProps {
  companyName: string;
  setCompanyName: (name: string) => void;
  businessType: string;
  setBusinessType: (type: string) => void;
  workspaceMode: WorkspaceMode;
  setWorkspaceMode: (mode: WorkspaceMode) => void;
  industry: WorkspaceIndustry;
  setIndustry: (industry: WorkspaceIndustry) => void;
  domesticMarket: string;
  setDomesticMarket: React.Dispatch<React.SetStateAction<string>>;
  defaultDomesticMarket: string;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

const MODE_ORDER: WorkspaceMode[] = ["product_export", "industrial_mrv", "hybrid"];

const OnboardingForm: React.FC<OnboardingFormProps> = ({
  companyName,
  setCompanyName,
  businessType,
  setBusinessType,
  workspaceMode,
  setWorkspaceMode,
  industry,
  setIndustry,
  domesticMarket,
  setDomesticMarket,
  defaultDomesticMarket,
  isSubmitting,
  onSubmit
}) => {
  const t = useTranslations("onboarding");

  return (
    <Card className="w-full border-border/50 shadow-xl">
      <CardHeader className="items-center text-center">
        <CardTitle className="text-2xl">{t("title")}</CardTitle>
        <CardDescription>
          {t("subtitle")}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={onSubmit} className="space-y-6">
          
          <div className="space-y-2">
            <Label htmlFor="company-name">{t("companyName")} *</Label>
            <Input
              id="company-name"
              type="text"
              placeholder={t("companyNamePlaceholder")}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              disabled={isSubmitting}
              required />
            
          </div>

          
          <BusinessTypeSelector
            value={businessType}
            onChange={setBusinessType}
            disabled={isSubmitting} />

          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-primary" />
              Chế độ không gian làm việc *
            </Label>
            <p className="text-xs text-muted-foreground">
              Hệ thống chỉ hiển thị đúng các màn hình doanh nghiệp cần dùng (có thể đổi lại bất cứ lúc nào trong Cài đặt).
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              {MODE_ORDER.map((modeKey) => {
                const meta = WORKSPACE_MODE_META[modeKey];
                const selected = workspaceMode === modeKey;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setWorkspaceMode(modeKey)}
                    className={`flex items-start justify-between gap-3 rounded-xl border-2 p-3.5 text-left transition-all ${
                      selected
                        ? "border-primary bg-primary/8 shadow-xs"
                        : "border-border hover:border-primary/40 hover:bg-muted/30"
                    } ${isSubmitting ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-foreground">{meta.title}</p>
                      <p className="text-xs leading-relaxed text-muted-foreground">{meta.description}</p>
                    </div>
                    {selected ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="workspace-industry">Ngành hàng trọng tâm</Label>
            <select
              id="workspace-industry"
              aria-label="Ngành hàng trọng tâm"
              value={industry}
              disabled={isSubmitting}
              onChange={(e) => setIndustry(e.target.value as WorkspaceIndustry)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              {WORKSPACE_INDUSTRY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          
          <TargetMarketSelector
            selectedMarket={domesticMarket}
            onSelect={setDomesticMarket}
            defaultDomesticMarket={defaultDomesticMarket}
            disabled={isSubmitting} />
          

          
          <PlanInfo />

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={isSubmitting}>
            
            {isSubmitting ? t("creating") : t("continue")}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </form>
      </CardContent>
    </Card>);

};

export default OnboardingForm;
