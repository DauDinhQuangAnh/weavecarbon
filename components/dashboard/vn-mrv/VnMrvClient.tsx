"use client";
import PageHeader from "@/components/app/PageHeader";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileCheck2,
  FileLock2,
  FileSpreadsheet,
  FileText,
  Flame,
  Loader2,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useTranslations } from "next-intl";
import DataEntryScanTrigger from "@/components/ui/DataEntryScanTrigger";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EvidenceSelector } from "@/components/evidence/EvidenceSelector";
import {
  calculateVnMrvObligation,
  type VnMrvObligationResult,
} from "@/lib/ai/carbonDataAiService";
import { toast } from "sonner";
import { isApiError } from "@/lib/apiClient";
import { dataGovernanceApi, type DqlAssessment } from "@/lib/dataGovernanceApi";
import { industrialCoreApi, type IndustrialFacility } from "@/lib/industrialCoreApi";
import { fetchCorporateGhgInventories, type CorporateGhgInventory } from "@/lib/weave-v2/corporateGhgInventoryApi";
import { vnMrvApi, type VnMrvCase, type VnMrvFiling, type VnMrvPlan } from "@/lib/vnMrvApi";
import { demoCache, loadDemoData } from "@/lib/dashboard/loadDemoData";
import { selectLatestRevisions } from "@/lib/industrialOperations";

const today = "2026-09-15";

const BLOCKER_MAP: Record<string, { title: string; desc: string }> = {
  MRV_APPLICABILITY_UNRESOLVED: {
    title: "Chưa chốt tính áp dụng bắt buộc",
    desc: "Cơ sở chưa chốt trạng thái danh mục theo QĐ 42/2026/QĐ-TTg (cần chọn 'confirmed_listed' hoặc 'not_listed').",
  },
  MRV_MEASUREMENT_PLAN_REQUIRED: {
    title: "Thiếu kế hoạch giám sát",
    desc: "Chưa thiết lập kế hoạch đo đạc / giám sát phát thải được phê duyệt cho cơ sở.",
  },
  MRV_INVENTORY_NOT_READY: {
    title: "Kiểm kê KNK chưa sẵn sàng",
    desc: "Bản kiểm kê khí nhà kính doanh nghiệp chưa đạt trạng thái sẵn sàng cho thẩm tra (inventory_review_required).",
  },
  MRV_INVENTORY_BLOCKERS: {
    title: "Rào cản kiểm kê chưa xử lý",
    desc: "Bản chụp kết quả kiểm kê KNK còn chứa các điểm cần bổ sung thông tin (needs_information).",
  },
  MRV_DQL_GATE_FAILED: {
    title: "Cổng chất lượng DQL không đạt",
    desc: "Thiếu hồ sơ đánh giá DQL hoặc tồn tại chỉ số chất lượng dữ liệu ở mức không đạt chuẩn (L1 hoặc L2).",
  },
};

export default function VnMrvClient({ demo = false }: { demo?: boolean }) {
  const t = useTranslations("vnMrv");
  const { user } = useAuth();
  const isCompanyAdmin = user?.company_role === "root" || user?.is_root === true;
  const isViewer = user?.company_role === "viewer";

  const [facilities, setFacilities] = useState<IndustrialFacility[]>([]);
  const [cases, setCases] = useState<VnMrvCase[]>([]);
  const [plans, setPlans] = useState<VnMrvPlan[]>([]);
  const [filings, setFilings] = useState<VnMrvFiling[]>([]);
  const [inventories, setInventories] = useState<CorporateGhgInventory[]>([]);
  const [dqlAssessments, setDqlAssessments] = useState<DqlAssessment[]>([]);

  const [loading, setLoading] = useState(!demo);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApplyVnMrvAi = (fields: Record<string, unknown>) => {
    setCaseForm((prev) => ({
      ...prev,
      caseReference: (fields.caseReference as string) || prev.caseReference,
      applicabilityStatus: (fields.applicabilityStatus as string) || prev.applicabilityStatus,
      listingReference: (fields.listingReference as string) || prev.listingReference,
      sector: (fields.sector as string) || prev.sector,
      rationale: (fields.rationale as string) || prev.rationale,
    }));
  };

  const [showObligationModal, setShowObligationModal] = useState(false);
  const [diagElectricity, setDiagElectricity] = useState<number>(0);
  const [diagCoal, setDiagCoal] = useState<number>(0);
  const [diagDiesel, setDiagDiesel] = useState<number>(0);
  const [diagGas, setDiagGas] = useState<number>(0);
  const [diagBiomass, setDiagBiomass] = useState<number>(0);
  const [diagGridFactor, setDiagGridFactor] = useState<number>(0.6766);
  const [obligationResult, setObligationResult] = useState<VnMrvObligationResult | null>(null);

  const [showMau06Modal, setShowMau06Modal] = useState(false);
  const [selectedFilingForMau06, setSelectedFilingForMau06] = useState<VnMrvFiling | null>(null);

  const [caseForm, setCaseForm] = useState({
    caseReference: "",
    facilityRevisionId: "",
    reportingYear: 2026,
    sector: "industry_trade",
    applicabilityStatus: "undetermined",
    listingReference: "",
    listingEvidenceDocumentId: "",
    assessmentDate: today,
    rationale: "",
  });

  const [planForm, setPlanForm] = useState({
    caseId: "",
    planReference: "",
    sourceReference: "",
    methodology: "",
    qaqc: "",
    uncertainty: "",
    dqlIds: "",
    evidenceIds: "",
  });

  const [filingForm, setFilingForm] = useState({
    caseId: "",
    measurementPlanId: "",
    corporateInventoryId: "",
  });

  const load = useCallback(async () => {
    if (demo) {
      await loadDemoData();
      setFacilities(demoCache().getFacilities());
      setCases(demoCache().getMrvCases());
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [f, c, p, i, g, d] = await Promise.all([
        industrialCoreApi.facilities(),
        vnMrvApi.cases(),
        vnMrvApi.plans(),
        vnMrvApi.filings(),
        fetchCorporateGhgInventories(),
        dataGovernanceApi.dql().catch(() => [] as DqlAssessment[]),
      ]);
      setFacilities(f);
      setCases(c);
      setPlans(p);
      setFilings(i);
      setInventories(g);
      setDqlAssessments(d);
    } catch (e) {
      setError(isApiError(e) ? e.message : t("loadError"));
    } finally {
      setLoading(false);
    }
  }, [demo, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveCase = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (demo) {
      setSaving(true);
      setError(null);
      try {
        const fac = facilities.find((f) => f.id === caseForm.facilityRevisionId) || facilities[0];
        const x = demoCache().addMrvCase({
          facilityId: caseForm.facilityRevisionId || fac?.id || "demo-fac",
          facilityName: fac?.name || "Cơ sở sản xuất",
          caseReference: caseForm.caseReference || `MRV-${Date.now()}`,
          reportingYear: Number(caseForm.reportingYear) || 2026,
        });
        setCases((v) => [x, ...v]);
        setCaseForm({
          caseReference: "",
          facilityRevisionId: "",
          reportingYear: 2026,
          sector: "industry_trade",
          applicabilityStatus: "undetermined",
          listingReference: "",
          listingEvidenceDocumentId: "",
          assessmentDate: today,
          rationale: "",
        });
      } finally {
        setSaving(false);
      }
      return;
    }
    if (demo || saving) return;
    if (!isCompanyAdmin && !demo) {
      setError("Chỉ Company Admin / Quản trị viên mới có quyền tạo hồ sơ MRV.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...caseForm,
        listingReference: caseForm.listingReference || null,
        listingEvidenceDocumentId: caseForm.listingEvidenceDocumentId || null,
      };
      const x = await vnMrvApi.createCase(payload);
      setCases((v) => [x, ...v]);
      toast.success(`Đã tạo hồ sơ áp dụng ${x.caseReference}.`);
      setCaseForm({
        caseReference: "",
        facilityRevisionId: "",
        reportingYear: 2026,
        sector: "industry_trade",
        applicabilityStatus: "undetermined",
        listingReference: "",
        listingEvidenceDocumentId: "",
        assessmentDate: today,
        rationale: "",
      });
    } catch (x) {
      setError(isApiError(x) ? x.message : t("saveError"));
    } finally {
      setSaving(false);
    }
  };

  const savePlan = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (demo) {
      setSaving(true);
      setError(null);
      try {
        const x: VnMrvPlan = {
          id: `demo-plan-${Date.now()}`,
          caseId: planForm.caseId || cases[0]?.id || "demo-case-1",
          planReference: planForm.planReference || `PLAN-${Date.now()}`,
          revision: 1,
          planSha256: "demo-sha256",
        };
        setPlans((v) => [x, ...v]);
        setPlanForm({
          caseId: "",
          planReference: "",
          sourceReference: "",
          methodology: "",
          qaqc: "",
          uncertainty: "",
          dqlIds: "",
          evidenceIds: "",
        });
      } finally {
        setSaving(false);
      }
      return;
    }
    if (demo || saving) return;
    if (!isCompanyAdmin && !demo) {
      setError("Chỉ Company Admin / Quản trị viên mới có quyền tạo kế hoạch giám sát MRV.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const ids = (s: string) =>
        s
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean);
      const x = await vnMrvApi.createPlan({
        caseId: planForm.caseId,
        planReference: planForm.planReference,
        organizationalBoundary: { approach: "operational_control" },
        operationalBoundary: { scopes: ["scope1", "scope2"] },
        sourceMap: [{ reference: planForm.sourceReference }],
        methodology: { description: planForm.methodology },
        qaqcPlan: { description: planForm.qaqc },
        uncertaintyPlan: { description: planForm.uncertainty },
        dqlAssessmentIds: ids(planForm.dqlIds),
        evidenceDocumentIds: ids(planForm.evidenceIds),
      });
      setPlans((v) => [x, ...v]);
      toast.success(`Đã tạo kế hoạch đo lường ${x.planReference}.`);
      setPlanForm({
        caseId: "",
        planReference: "",
        sourceReference: "",
        methodology: "",
        qaqc: "",
        uncertainty: "",
        dqlIds: "",
        evidenceIds: "",
      });
    } catch (x) {
      setError(isApiError(x) ? x.message : t("saveError"));
    } finally {
      setSaving(false);
    }
  };

  const prepare = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (demo) {
      setSaving(true);
      setError(null);
      try {
        const x: VnMrvFiling = {
          id: `demo-filing-${Date.now()}`,
          caseId: filingForm.caseId || cases[0]?.id || "demo-case-1",
          measurementPlanId: filingForm.measurementPlanId || "demo-plan-1",
          corporateInventoryId: filingForm.corporateInventoryId || "demo-inv-1",
          readinessStatus: "ready_for_internal_review",
          blockers: [],
          payloadSha256: `demo-filing-sha-${Date.now()}`,
          disclaimer: "Hồ sơ MRV nội bộ, chưa nộp cơ quan quản lý.",
        };
        setFilings((v) => [x, ...v]);
      } finally {
        setSaving(false);
      }
      return;
    }
    if (demo || saving) return;
    if (!isCompanyAdmin && !demo) {
      setError("Chỉ Company Admin / Quản trị viên mới có quyền chuẩn bị hồ sơ nộp MRV.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const x = await vnMrvApi.prepareFiling(filingForm);
      setFilings((v) => [x, ...v]);
      toast.success("Đã tạo snapshot chuẩn bị hồ sơ.");
    } catch (x) {
      setError(isApiError(x) ? x.message : t("saveError"));
    } finally {
      setSaving(false);
    }
  };

  const downloadFilingCsv = (filing: VnMrvFiling) => {
    const c = cases.find((item) => item.id === filing.caseId);
    const p = plans.find((item) => item.id === filing.measurementPlanId);
    const inv = inventories.find((item) => item.id === filing.corporateInventoryId);
    const fac = facilities.find((item) => item.id === c?.facilityRevisionId);

    const rows = [
      ["MUC_BAO_CAO", "THONG_TIN", "GIA_TRI"],
      ["HO_SO_MRV", "Ma ho so (Case Reference)", c?.caseReference || ""],
      ["HO_SO_MRV", "Co so san xuat", fac?.name || c?.facilityRevisionId || ""],
      ["HO_SO_MRV", "Nam bao cao", String(c?.reportingYear || "")],
      ["HO_SO_MRV", "Linh vuc", c?.sector || ""],
      ["HO_SO_MRV", "Trang thai ap dung", c?.applicabilityStatus || ""],
      ["HO_SO_MRV", "Giai trinh phap ly", (c?.rationale || "").replace(/"/g, '""')],
      ["KE_HOACH_GIAM_SAT", "Ma ke hoach (Plan Reference)", p?.planReference || ""],
      ["KE_HOACH_GIAM_SAT", "Revision", String(p?.revision || "1")],
      ["KE_HOACH_GIAM_SAT", "Ma bam toan ven SHA-256", p?.planSha256 || ""],
      ["KIEM_KE_KNK", "Ma kiem ke doanh nghiep", inv?.inventoryReference || ""],
      ["KIEM_KE_KNK", "Tong phat thai Scope 1 + 2 (tCO2e)", String(inv?.result?.totals?.grossScope1AndLocationScope2KgCo2e ? (inv.result.totals.grossScope1AndLocationScope2KgCo2e / 1000).toFixed(2) : "0")],
      ["DANH_GIA_SAN_SANG", "Trang thai san sang nop", filing.readinessStatus],
      ["DANH_GIA_SAN_SANG", "Danh sach rao can (Blockers)", (filing.blockers || []).join("; ") || "Khong co rao can"],
      ["DANH_GIA_SAN_SANG", "Ma bam ho so (Payload SHA-256)", filing.payloadSha256 || ""],
      ["TUAN_THU_PHAP_LY", "Khung phap ly", "Nghi dinh 06/2022/ND-CP, Nghi dinh 119/2025/ND-CP, Nghi dinh 83/2026/ND-CP, Quyet dinh 42/2026/QD-TTg"],
      ["TUAN_THU_PHAP_LY", "Tuyen bo phap ly", (filing.disclaimer || "Internal preparation workflow only").replace(/"/g, '""')],
    ];

    const csvContent = "\uFEFF" + rows.map((r) => r.map((cell) => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MRV_HoSoNop_${c?.caseReference || filing.id}_${today}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadFilingAuditJson = (filing: VnMrvFiling) => {
    const c = cases.find((item) => item.id === filing.caseId);
    const p = plans.find((item) => item.id === filing.measurementPlanId);
    const inv = inventories.find((item) => item.id === filing.corporateInventoryId);
    const fac = facilities.find((item) => item.id === c?.facilityRevisionId);

    const dossier = {
      filingId: filing.id,
      exportTimestamp: new Date().toISOString(),
      readinessStatus: filing.readinessStatus,
      blockers: filing.blockers,
      payloadSha256: filing.payloadSha256,
      disclaimer: filing.disclaimer,
      case: c || null,
      facility: fac || null,
      plan: p || null,
      inventorySummary: inv
        ? {
            id: inv.id,
            inventoryReference: inv.inventoryReference,
            revision: inv.revision,
            status: inv.automatedStatus,
            result: inv.result,
          }
        : null,
      legalFramework: {
        standards: [
          "Nghị định 06/2022/NĐ-CP",
          "Nghị định 119/2025/NĐ-CP",
          "Nghị định 83/2026/NĐ-CP",
          "Quyết định 42/2026/QĐ-TTg",
        ],
        notice: "Bản sao lưu kiểm toán hồ sơ MRV chuẩn bị nội bộ của doanh nghiệp.",
      },
    };

    const blob = new Blob([JSON.stringify(dossier, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MRV_Dossier_${c?.caseReference || filing.id}_audit_${today}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCalculateObligation = () => {
    const res = calculateVnMrvObligation({
      electricityKwh: diagElectricity,
      coalTons: diagCoal,
      dieselLiters: diagDiesel,
      naturalGasM3: diagGas,
      biomassTons: diagBiomass,
      gridFactor: diagGridFactor,
    });
    setObligationResult(res);
  };

  const handleApplyObligationToCase = () => {
    if (!obligationResult) return;
    setCaseForm((prev) => ({
      ...prev,
      applicabilityStatus: obligationResult.isMandatoryListed ? "confirmed_listed" : "not_listed",
      listingReference: obligationResult.isMandatoryListed ? "QĐ 13/2024/QĐ-TTg Mục II" : "Dưới ngưỡng 1.000 TOE",
      rationale: `Chẩn đoán theo ngưỡng: Tổng năng lượng ${obligationResult.totalEnergyToe} TOE, phát thải ${obligationResult.totalEmissionsTco2e} tCO2e. ${obligationResult.classificationVerdict}`,
    }));
    setShowObligationModal(false);
    toast.success("Đã áp dụng kết quả chẩn đoán nghĩa vụ KNK vào Hồ sơ Case!");
  };

  const handleOpenMau06 = (filing: VnMrvFiling) => {
    setSelectedFilingForMau06(filing);
    setShowMau06Modal(true);
  };

  const getFilingGhgSummary = (filing: VnMrvFiling | null, allInventories: CorporateGhgInventory[]) => {
    const inv = filing ? allInventories.find((item) => item.id === filing.corporateInventoryId) : undefined;
    const scope1Kg = inv?.result?.totals?.scope1KgCo2e;
    const scope2Kg = inv?.result?.totals?.scope2LocationBasedKgCo2e;
    const totalKg = inv?.result?.totals?.grossScope1AndLocationScope2KgCo2e;
    const toT = (kg: number | null | undefined) =>
    typeof kg === "number" && Number.isFinite(kg) ? Number((kg / 1000).toFixed(2)) : null;

    // No sample numbers: without a linked inventory every figure stays empty.
    const scope1Tco2e = toT(scope1Kg);
    const scope2Tco2e = toT(scope2Kg);
    const totalTco2e =
    toT(totalKg) ?? (
    scope1Tco2e != null || scope2Tco2e != null ?
    Number(((scope1Tco2e || 0) + (scope2Tco2e || 0)).toFixed(2)) :
    null);

    interface ActivityItem {
      scope?: string;
      activityValue?: number;
      activityUnit?: string;
      fuelType?: string;
      category?: string;
      emissionFactor?: number;
      factorUnit?: string;
    }

    const activities = (inv?.activitySnapshot || []) as ActivityItem[];
    const fuelActivities = activities.filter((a) => a.scope === "scope1");
    const fuelDesc = fuelActivities.length > 0 ?
    fuelActivities.map((a) => `${Number(a.activityValue || 0).toLocaleString("vi-VN")} ${a.activityUnit || "L"} (${a.fuelType || a.category || "Nhiên liệu"})`).join(" + ") :
    "Chưa có dữ liệu";
    const fuelEf = fuelActivities.length > 0 && fuelActivities[0].emissionFactor ?
    `${fuelActivities[0].emissionFactor} ${fuelActivities[0].factorUnit || "kg CO2e/đơn vị"}` :
    "—";

    const elecActivities = activities.filter((a) => a.scope === "scope2");
    const elecTotalKwh = elecActivities.reduce((sum, a) => sum + (Number(a.activityValue) || 0), 0);
    const elecDesc = elecTotalKwh > 0 ? `${elecTotalKwh.toLocaleString("vi-VN")} kWh` : "Chưa có dữ liệu";
    const elecEf = elecActivities.length > 0 && elecActivities[0].emissionFactor ?
    `${elecActivities[0].emissionFactor} ${elecActivities[0].factorUnit || "kg CO2e/kWh"}` :
    "—";

    return {
      hasData: totalTco2e != null,
      scope1Tco2e,
      scope2Tco2e,
      totalTco2e,
      fuelDesc,
      fuelEf,
      elecDesc,
      elecEf,
      inventoryRef: inv?.inventoryReference || "Chưa liên kết inventory",
      inventoryRev: inv?.revision ?? null
    };
  };

  const formatTco2e = (value: number | null, locale = "vi-VN") =>
  value == null ?
  "Chưa có dữ liệu" :
  value.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 2 });

  const handleExportMau06 = () => {
    if (!selectedFilingForMau06) return;
    const c = cases.find((item) => item.id === selectedFilingForMau06.caseId);
    const p = plans.find((item) => item.id === selectedFilingForMau06.measurementPlanId);
    const fac = facilities.find((item) => item.id === c?.facilityRevisionId);
    const ghg = getFilingGhgSummary(selectedFilingForMau06, inventories);

    const report06 = {
      template: "MẪU SỐ 06 - BÁO CÁO KIỂM KÊ KHÍ NHÀ KÍNH CẤP CƠ SỞ",
      legalReference: "Thông tư số 17/2022/TT-BTNMT & Thông tư số 38/2023/TT-BCT",
      facility: {
        name: fac?.name || "Chưa chọn cơ sở",
        code: fac?.facilityReference || "—",
        address: "Chưa khai báo — cần bổ sung trước khi nộp",
        sector: c?.sector || "Công Thương (industry_trade)",
      },
      reportingPeriod: `${c?.reportingYear || 2026} (Kỳ kiểm kê 02 năm)`,
      methodology: p?.planReference ? `Kế hoạch ${p.planReference}: Hệ số phát thải IPCC 2006 / MoNRE` : "Phương pháp tính toán theo hệ số phát thải IPCC 2006 / MoNRE",
      scopeBreakdown: {
        scope1_combustion: ghg.scope1Tco2e == null ? "Chưa có dữ liệu" : `${formatTco2e(ghg.scope1Tco2e, "en-US")} tCO2e (${ghg.fuelDesc})`,
        scope2_grid_electricity: ghg.scope2Tco2e == null ? "Chưa có dữ liệu" : `${formatTco2e(ghg.scope2Tco2e, "en-US")} tCO2e (EF = ${ghg.elecEf})`,
        total_emissions: ghg.totalTco2e == null ? "Chưa có dữ liệu" : `${formatTco2e(ghg.totalTco2e, "en-US")} tCO2e`,
        inventoryReference: ghg.inventoryRef,
        inventoryRevision: ghg.inventoryRev,
      },
      uncertaintyAssessment: p?.uncertaintyPlan?.description?.trim() || (p?.planReference ? `Chưa ghi trong kế hoạch ${p.planReference}` : "Chưa có kế hoạch đo lường"),
      qaqcPlan: p?.qaqcPlan?.description?.trim() || (p?.planReference ? `Chưa ghi trong kế hoạch ${p.planReference}` : "Chưa có kế hoạch đo lường"),
      submissionAuthority: "Sở Tài nguyên và Môi trường / Bộ Công Thương",
      documentStatus: "BẢN NHÁP NỘI BỘ — chưa nộp cơ quan nhà nước, chưa thẩm tra",
      readinessStatus: selectedFilingForMau06.readinessStatus,
      blockers: selectedFilingForMau06.blockers,
      payloadSha256: selectedFilingForMau06.payloadSha256,
      generatedDate: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(report06, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Mau06_BaoCaoKiemKeKNK_${c?.caseReference || "CoSo"}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Đã tải tệp Báo cáo kiểm kê KNK Mẫu 06 (JSON)!");
  };

  const toggleDqlSelection = (dqlId: string) => {
    const current = planForm.dqlIds
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    const exists = current.includes(dqlId);
    const updated = exists ? current.filter((id) => id !== dqlId) : [...current, dqlId];
    setPlanForm({ ...planForm, dqlIds: updated.join(", ") });
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      </div>
    );
  }

  const select = "h-10 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500";

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description")}
        meta={<><span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-xs font-semibold text-primary">G2-03 · Báo cáo MRV quốc gia (NĐ 06/2022/NĐ-CP)</span></>}
        actions={<>
          {isCompanyAdmin ? (
            <Badge variant="secondary" className="px-3 py-1 text-xs">
              <ShieldCheck className="mr-1 h-3.5 w-3.5" />
              Company Admin (toàn quyền quản trị MRV)
            </Badge>
          ) : (
            <Badge variant="outline" className="border-warning/40 px-3 py-1 text-xs text-warning">
              <ShieldAlert className="mr-1 h-3.5 w-3.5" />
              Chế độ xem ({user?.company_role || "member"})
            </Badge>
          )}
        </>}
      />

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}


      <section className="grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
        {/* Case Card */}
        <Card className="border shadow-xs">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-bold text-slate-900">{t("caseTitle")}</CardTitle>
                <CardDescription className="text-xs text-slate-600 mt-0.5">{t("caseDescription")}</CardDescription>
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // Open empty: the verdict appears only after the user's own figures are calculated.
                    setObligationResult(null);
                    setShowObligationModal(true);
                  }}
                  className="h-8 border-emerald-300 bg-emerald-50 text-xs font-medium text-emerald-900 hover:bg-emerald-100 flex items-center gap-1.5 transition-colors"
                >
                  <Calculator className="h-3.5 w-3.5 text-emerald-600" />
                  Tính ngưỡng bắt buộc (QĐ 13)
                </Button>

                <DataEntryScanTrigger
                  contextKey="vn_mrv"
                  demo={demo}
                  disabled={(!demo && isViewer) || saving}
                  variant="dialog_header"
                  fileButtonLabel="Quét Quyết định / MRV AI"
                  cameraButtonLabel="Chụp văn bản"
                  onApply={handleApplyVnMrvAi}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <form className="space-y-3" onSubmit={saveCase}>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Mã hồ sơ (Case Reference)</label>
                <Input
                  required
                  disabled={(!demo && isViewer) || saving}
                  placeholder={t("caseReference")}
                  value={caseForm.caseReference}
                  onChange={(e) => setCaseForm({ ...caseForm, caseReference: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">{t("selectFacility")}</label>
                <select
                  required
                  disabled={(!demo && isViewer) || saving}
                  className={select}
                  value={caseForm.facilityRevisionId}
                  onChange={(e) => setCaseForm({ ...caseForm, facilityRevisionId: e.target.value })}
                >
                  <option value="">{t("selectFacility")}</option>
                  {selectLatestRevisions(facilities, (item) => item.facilityReference).map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Trạng thái danh mục bắt buộc</label>
                <select
                  disabled={(!demo && isViewer) || saving}
                  className={select}
                  value={caseForm.applicabilityStatus}
                  onChange={(e) => setCaseForm({ ...caseForm, applicabilityStatus: e.target.value })}
                >
                  <option value="undetermined">undetermined (Chưa xác định)</option>
                  <option value="potentially_listed">potentially listed (Có khả năng thuộc danh mục)</option>
                  <option value="confirmed_listed">confirmed listed (Bắt buộc kiểm kê QĐ 42/2026)</option>
                  <option value="not_listed">not listed (Không thuộc đối tượng)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Mã quyết định / danh mục</label>
                <Input
                  disabled={(!demo && isViewer) || saving}
                  placeholder={t("listingReference")}
                  value={caseForm.listingReference}
                  onChange={(e) => setCaseForm({ ...caseForm, listingReference: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Tài liệu pháp lý chứng minh</label>
                <EvidenceSelector
                  value={caseForm.listingEvidenceDocumentId}
                  onChange={(id) => setCaseForm({ ...caseForm, listingEvidenceDocumentId: id })}
                  disabled={(!demo && isViewer) || saving}
                  placeholder="Chọn chứng từ pháp lý từ Vault..."
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Căn cứ pháp lý & giải trình</label>
                <Textarea
                  required
                  disabled={(!demo && isViewer) || saving}
                  placeholder={t("rationale")}
                  value={caseForm.rationale}
                  onChange={(e) => setCaseForm({ ...caseForm, rationale: e.target.value })}
                />
              </div>
              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                disabled={(!demo && isViewer) || saving}
              >
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("createCase")}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Plan Card */}
        <Card className="border shadow-xs">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-base font-bold text-slate-900">{t("planTitle")}</CardTitle>
            <CardDescription className="text-xs text-slate-600">{t("planDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <form className="space-y-3" onSubmit={savePlan}>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">{t("selectCase")}</label>
                <select
                  required
                  disabled={(!demo && isViewer) || saving}
                  className={select}
                  value={planForm.caseId}
                  onChange={(e) => setPlanForm({ ...planForm, caseId: e.target.value })}
                >
                  <option value="">{t("selectCase")}</option>
                  {cases.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.caseReference}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Mã kế hoạch giám sát</label>
                <Input
                  required
                  disabled={(!demo && isViewer) || saving}
                  placeholder={t("planReference")}
                  value={planForm.planReference}
                  onChange={(e) => setPlanForm({ ...planForm, planReference: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Mã nguồn phát thải</label>
                <Input
                  required
                  disabled={(!demo && isViewer) || saving}
                  placeholder={t("sourceReference")}
                  value={planForm.sourceReference}
                  onChange={(e) => setPlanForm({ ...planForm, sourceReference: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Phương pháp đo đạc</label>
                <Textarea
                  required
                  disabled={(!demo && isViewer) || saving}
                  placeholder={t("methodology")}
                  value={planForm.methodology}
                  onChange={(e) => setPlanForm({ ...planForm, methodology: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Kế hoạch QA/QC</label>
                <Textarea
                  required
                  disabled={(!demo && isViewer) || saving}
                  placeholder="Quy trình kiểm soát chất lượng QA/QC..."
                  value={planForm.qaqc}
                  onChange={(e) => setPlanForm({ ...planForm, qaqc: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Độ không đảm bảo đo (Uncertainty)</label>
                <Textarea
                  required
                  disabled={(!demo && isViewer) || saving}
                  placeholder={t("uncertainty")}
                  value={planForm.uncertainty}
                  onChange={(e) => setPlanForm({ ...planForm, uncertainty: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Liên kết hồ sơ DQL</label>
                {dqlAssessments.length > 0 ? (
                  <div className="max-h-36 overflow-y-auto rounded-md border border-slate-200 bg-slate-50/50 p-2 space-y-1.5 text-xs">
                    {dqlAssessments.map((dql) => {
                      const selected = planForm.dqlIds
                        .split(",")
                        .map((x) => x.trim())
                        .includes(dql.id);
                      const isLowQuality = ["L1", "L2"].includes(dql.dataQualityLevel);
                      return (
                        <div
                          key={dql.id}
                          onClick={() => (demo || !isViewer) && toggleDqlSelection(dql.id)}
                          className={`flex items-center justify-between p-1.5 rounded cursor-pointer transition-colors ${
                            selected ? "bg-emerald-100 border border-emerald-300" : "bg-white hover:bg-slate-100 border border-slate-100"
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <input
                              type="checkbox"
                              checked={selected}
                              readOnly
                              className="rounded text-emerald-600 focus:ring-emerald-500"
                            />
                            <span className="font-medium text-slate-800 truncate">{dql.subjectReference || dql.id.slice(0, 8)}</span>
                          </div>
                          <Badge
                            variant={isLowQuality ? "destructive" : "outline"}
                            className="text-[10px] shrink-0 font-semibold"
                          >
                            {dql.dataQualityLevel} ({dql.overallScore}/5)
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <Input
                    disabled={(!demo && isViewer) || saving}
                    placeholder={t("dqlIds")}
                    value={planForm.dqlIds}
                    onChange={(e) => setPlanForm({ ...planForm, dqlIds: e.target.value })}
                  />
                )}
                {planForm.dqlIds && (
                  <p className="text-[11px] text-slate-500 mt-1 truncate">
                    Đã chọn {planForm.dqlIds.split(",").filter(Boolean).length} DQL: {planForm.dqlIds}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">Bằng chứng liên kết</label>
                <EvidenceSelector
                  value=""
                  onChange={(id) => {
                    if (!id) return;
                    const cur = planForm.evidenceIds
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean);
                    if (!cur.includes(id)) {
                      setPlanForm({ ...planForm, evidenceIds: [...cur, id].join(", ") });
                    }
                  }}
                  disabled={(!demo && isViewer) || saving}
                  placeholder="Thêm chứng từ vào kế hoạch..."
                />
                {planForm.evidenceIds && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {planForm.evidenceIds
                      .split(",")
                      .map((x) => x.trim())
                      .filter(Boolean)
                      .map((id) => (
                        <Badge key={id} variant="secondary" className="text-[10px] flex items-center gap-1">
                          {id.slice(0, 8)}...
                          <button
                            type="button"
                            onClick={() => {
                              const remaining = planForm.evidenceIds
                                .split(",")
                                .map((x) => x.trim())
                                .filter((item) => item !== id);
                              setPlanForm({ ...planForm, evidenceIds: remaining.join(", ") });
                            }}
                            className="text-slate-400 hover:text-red-500"
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                  </div>
                )}
              </div>
              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                disabled={(!demo && isViewer) || saving}
              >
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("createPlan")}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Filing Card */}
        <Card className="border shadow-xs">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="text-base font-bold text-slate-900">{t("filingTitle")}</CardTitle>
            <CardDescription className="text-xs text-slate-600">{t("filingDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="pt-5 space-y-4">
            <form className="space-y-3" onSubmit={prepare}>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">{t("selectCase")}</label>
                <select
                  required
                  disabled={(!demo && isViewer) || saving}
                  className={select}
                  value={filingForm.caseId}
                  onChange={(e) =>
                    setFilingForm({ ...filingForm, caseId: e.target.value, measurementPlanId: "" })
                  }
                >
                  <option value="">{t("selectCase")}</option>
                  {cases.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.caseReference}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">{t("selectPlan")}</label>
                <select
                  required
                  disabled={(!demo && isViewer) || saving}
                  className={select}
                  value={filingForm.measurementPlanId}
                  onChange={(e) => setFilingForm({ ...filingForm, measurementPlanId: e.target.value })}
                >
                  <option value="">{t("selectPlan")}</option>
                  {plans
                    .filter((x) => x.caseId === filingForm.caseId)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.planReference}
                      </option>
                    ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">{t("selectInventory")}</label>
                <select
                  required
                  disabled={(!demo && isViewer) || saving}
                  className={select}
                  value={filingForm.corporateInventoryId}
                  onChange={(e) => setFilingForm({ ...filingForm, corporateInventoryId: e.target.value })}
                >
                  <option value="">{t("selectInventory")}</option>
                  {inventories.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.inventoryReference} · rev {x.revision}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                disabled={(!demo && isViewer) || saving}
              >
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t("prepareFiling")}
              </Button>
            </form>

            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Hồ sơ nộp MRV ({filings.length})
                </h4>
              </div>
              {filings.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">Chưa có hồ sơ nào được chuẩn bị</p>
              ) : (
                filings.map((x) => {
                  const isReady = x.readinessStatus === "ready_for_specialist_review";
                  return (
                    <div
                      key={x.id}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5 space-y-2.5 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileLock2 className={`h-4 w-4 ${isReady ? "text-emerald-600" : "text-amber-500"}`} />
                          <span className="text-xs font-semibold text-slate-800">
                            {x.caseId ? cases.find((c) => c.id === x.caseId)?.caseReference || x.id.slice(0, 8) : x.id.slice(0, 8)}
                          </span>
                        </div>
                        <Badge
                          variant={isReady ? "default" : "outline"}
                          className={`font-semibold text-[11px] ${
                            isReady ? "bg-emerald-600 hover:bg-emerald-700" : "border-amber-400 text-amber-800 bg-amber-50"
                          }`}
                        >
                          {x.readinessStatus}
                        </Badge>
                      </div>

                      {x.blockers.length > 0 ? (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            Rào cản chất lượng ({x.blockers.length}):
                          </p>
                          <div className="space-y-1">
                            {x.blockers.map((blockerKey) => {
                              const info = BLOCKER_MAP[blockerKey] || {
                                title: blockerKey,
                                desc: "Cần rà soát và bổ sung thông tin.",
                              };
                              return (
                                <div
                                  key={blockerKey}
                                  className="text-[11px] bg-red-50/80 border border-red-100 rounded-lg p-2 text-red-900"
                                >
                                  <span className="font-semibold">{info.title}: </span>
                                  <span className="text-red-700">{info.desc}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t("noBlockers")}
                        </p>
                      )}

                      {/* Export Dossier Buttons */}
                      <div className="pt-2 flex flex-wrap gap-2 border-t border-slate-200/60">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenMau06(x)}
                          className="h-7 text-[11px] border-emerald-400 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 px-2.5 font-medium"
                        >
                          <FileSpreadsheet className="w-3 h-3 mr-1 text-emerald-700" />
                          Báo cáo Mẫu 06 (TT 17/2022)
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => downloadFilingCsv(x)}
                          className="h-7 text-[11px] border-emerald-300 text-emerald-700 hover:bg-emerald-50 px-2.5"
                        >
                          <Download className="w-3 h-3 mr-1" />
                          Tải Hồ sơ Nộp MRV (CSV)
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => downloadFilingAuditJson(x)}
                          className="h-7 text-[11px] border-slate-300 text-slate-700 hover:bg-slate-100 px-2.5"
                        >
                          <FileText className="w-3 h-3 mr-1" />
                          Bằng chứng Audit (JSON)
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      <Card className="border bg-slate-50/50">
        <CardContent className="flex gap-3 p-5">
          <ClipboardCheck className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">{t("legalNotice")}</p>
        </CardContent>
      </Card>

      {/* Dialog 1: AI Obligation Diagnostic Modal */}
      <Dialog open={showObligationModal} onOpenChange={setShowObligationModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-slate-900">
              <Calculator className="h-5 w-5 text-emerald-600" />
              Chẩn đoán nghĩa vụ kiểm kê KNK (QĐ 13/2024 & QĐ 42/2026)
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Nhập số liệu tiêu thụ năng lượng hàng năm của cơ sở để tính theo công thức xem cơ sở có vượt ngưỡng 1.000 TOE hoặc 3.000 tCO2e hay không.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 py-2 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                Điện năng tiêu thụ (kWh/năm)
              </label>
              <Input
                type="number"
                value={diagElectricity}
                onChange={(e) => setDiagElectricity(Number(e.target.value))}
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-rose-500" />
                Than đá sử dụng (tấn/năm)
              </label>
              <Input
                type="number"
                value={diagCoal}
                onChange={(e) => setDiagCoal(Number(e.target.value))}
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Dầu DO máy phát & lò đốt (lít/năm)</label>
              <Input
                type="number"
                value={diagDiesel}
                onChange={(e) => setDiagDiesel(Number(e.target.value))}
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Viên nén sinh khối / Biomass (tấn/năm)</label>
              <Input
                type="number"
                value={diagBiomass}
                onChange={(e) => setDiagBiomass(Number(e.target.value))}
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Khí đốt tự nhiên CNG/LPG (m3/năm)</label>
              <Input
                type="number"
                value={diagGas}
                onChange={(e) => setDiagGas(Number(e.target.value))}
                className="h-8 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Hệ số lưới điện Cục BĐKH (tCO2/MWh)</label>
              <Input
                type="number"
                step="0.0001"
                value={diagGridFactor}
                onChange={(e) => setDiagGridFactor(Number(e.target.value))}
                className="h-8 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <Button size="sm" onClick={handleCalculateObligation} className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
              Tính toán & Đối soát Ngưỡng
            </Button>
          </div>

          {/* Diagnostic Result Display */}
          {obligationResult && (
            <div className="p-4 rounded-xl border border-border/80 bg-slate-50 text-xs space-y-3 mt-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-sm">Kết quả Đánh giá Pháp lý</span>
                <Badge
                  variant={obligationResult.isMandatoryListed ? "default" : "secondary"}
                  className={
                    obligationResult.isMandatoryListed
                      ? "bg-rose-600 text-white font-semibold"
                      : "bg-emerald-100 text-emerald-800 font-semibold"
                  }
                >
                  {obligationResult.isMandatoryListed ? "BẮT BUỘC KIỂM KÊ KNK" : "CHƯA BẮT BUỘC"}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-white border border-slate-200">
                <div>
                  <p className="text-slate-500 text-[11px]">Tổng Tiêu thụ Năng lượng</p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">
                    {obligationResult.totalEnergyToe.toLocaleString("vi-VN")} TOE
                  </p>
                  <span className="text-[10px] text-slate-500">
                    Ngưỡng luật định: {obligationResult.energyThresholdToe} TOE (
                    {obligationResult.energyExceeded ? "VƯỢT TRẦN" : "DƯỚI TRẦN"})
                  </span>
                </div>
                <div>
                  <p className="text-slate-500 text-[11px]">Tổng Phát thải Khí nhà kính</p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">
                    {obligationResult.totalEmissionsTco2e.toLocaleString("vi-VN")} tCO2e
                  </p>
                  <span className="text-[10px] text-slate-500">
                    Ngưỡng luật định: {obligationResult.emissionsThresholdTco2e} tCO2e (
                    {obligationResult.emissionsExceeded ? "VƯỢT TRẦN" : "DƯỚI TRẦN"})
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="font-semibold text-slate-800">{obligationResult.isMandatoryListed ? "Các nghĩa vụ pháp lý phải thi hành:" : "Chưa bắt buộc theo số liệu đã nhập. Các nghĩa vụ dưới đây chỉ áp dụng nếu cơ sở thuộc danh mục:"}</p>
                {obligationResult.statutoryDeadlines.map((item, idx) => (
                  <div key={idx} className="p-2 rounded bg-white border border-slate-200 text-[11px] space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-800">• {item.obligation}</span>
                      <span className="text-emerald-700 font-mono text-[10px]">{item.deadline}</span>
                    </div>
                    <p className="text-slate-400 text-[10px]">Căn cứ: {item.legalBasis}</p>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex justify-end">
                <Button
                  size="sm"
                  onClick={handleApplyObligationToCase}
                  className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                >
                  Áp dụng kết luận này vào Form Hồ sơ Case ↓
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog 2: Mau 06 Report Exporter Modal */}
      <Dialog open={showMau06Modal} onOpenChange={setShowMau06Modal}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2 text-slate-900">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              MẪU SỐ 06: BÁO CÁO KIỂM KÊ KHÍ NHÀ KÍNH CẤP CƠ SỞ
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Mẫu biểu chuẩn hóa theo Thông tư số 17/2022/TT-BTNMT & Thông tư số 38/2023/TT-BCT để nộp Sở Tài nguyên và Môi trường.
            </DialogDescription>
          </DialogHeader>

          {selectedFilingForMau06 && (
            <div className="space-y-4 text-xs py-2">
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between text-slate-700">
                  <span>
                    <strong>Cơ quan tiếp nhận:</strong> Sở Tài nguyên và Môi trường / Bộ Công Thương
                  </span>
                  <Badge variant="outline" className="text-emerald-700 border-emerald-300 bg-emerald-50 text-[10px]">
                    KỲ KIỂM KÊ {cases.find((c) => c.id === selectedFilingForMau06.caseId)?.reportingYear ?? "—"}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                  <p>
                    <strong>Mã hồ sơ:</strong>{" "}
                    {cases.find((c) => c.id === selectedFilingForMau06.caseId)?.caseReference || "—"}
                  </p>
                  <p>
                    <strong>Cơ sở:</strong>{" "}
                    {facilities.find(
                      (f) =>
                        f.id ===
                        cases.find((c) => c.id === selectedFilingForMau06.caseId)?.facilityRevisionId
                    )?.name || "Chưa chọn cơ sở"}
                  </p>
                  <p>
                    <strong>Lĩnh vực:</strong> Công Thương (industry_trade)
                  </p>
                  <p>
                    <strong>Mã băm hồ sơ (SHA-256):</strong>{" "}
                    <span className="font-mono text-[10px]">
                      {selectedFilingForMau06.payloadSha256
                        ? `${selectedFilingForMau06.payloadSha256.slice(0, 16)}...`
                        : "Chưa có mã băm"}
                    </span>
                  </p>
                </div>
              </div>

              {/* Table Preview */}
              {(() => {
                const ghg = getFilingGhgSummary(selectedFilingForMau06, inventories);
                return (
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                        <tr>
                          <th className="p-2.5">Phạm vi / Nguồn phát thải</th>
                          <th className="p-2.5">Dữ liệu hoạt động</th>
                          <th className="p-2.5">Hệ số phát thải (EF)</th>
                          <th className="p-2.5 text-right">Lượng phát thải (tCO2e)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="p-2.5 font-medium">Scope 1: Đốt nhiên liệu cố định & vận hành</td>
                          <td className="p-2.5">{ghg.fuelDesc}</td>
                          <td className="p-2.5 font-mono">{ghg.fuelEf}</td>
                          <td className="p-2.5 text-right font-mono font-semibold">
                            {formatTco2e(ghg.scope1Tco2e)}
                          </td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-medium">Scope 2: Điện lưới EVN mua ngoài</td>
                          <td className="p-2.5">{ghg.elecDesc}</td>
                          <td className="p-2.5 font-mono">{ghg.elecEf}</td>
                          <td className="p-2.5 text-right font-mono font-semibold">
                            {formatTco2e(ghg.scope2Tco2e)}
                          </td>
                        </tr>
                        <tr className="bg-emerald-50/60 font-bold text-emerald-900">
                          <td className="p-2.5" colSpan={3}>
                            TỔNG LƯỢNG PHÁT THẢI KHÍ NHÀ KÍNH CƠ SỞ (Scope 1 + Scope 2)
                          </td>
                          <td className="p-2.5 text-right font-mono text-sm">
                            {formatTco2e(ghg.totalTco2e)}{ghg.totalTco2e == null ? "" : " tCO2e"}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                Bản xem trước nội bộ dựng từ hồ sơ áp dụng, kế hoạch đo lường và inventory đã chọn. Mã SHA-256 giúp đối chiếu nội dung không bị thay đổi; đây không phải chữ ký số, chưa được thẩm tra và chưa phải hồ sơ đã nộp.
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setShowMau06Modal(false)} className="text-xs">
              Đóng
            </Button>
            <Button size="sm" onClick={handleExportMau06} className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5">
              <Download className="h-3.5 w-3.5" />
              Tải Bộ Hồ sơ Mẫu 06 (JSON & Bản in)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
