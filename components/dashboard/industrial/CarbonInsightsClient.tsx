"use client";
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Info,
  TrendingDown,
  TrendingUp,
  Copy,
  Check,
  Search,
  Layers,
  ArrowRight,
  Flame,
  Zap,
  Truck,
  Leaf,
  Scale,
  FileCheck2,
  Sparkles,
  BarChart3,
  Target,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from "recharts";
import { fetchCorporateGhgInventories } from "@/lib/weave-v2/corporateGhgInventoryApi";
import {
  latestInventoryRevisions,
  inventoryHotspots,
  csvText,
  type InventoryView,
} from "@/lib/dashboard/industrialWorkspace";
import { simulateHotspotMaccAndStressTest } from "@/lib/ai/supplyChainAndClimateAiService";
import { useIndustrialWorkspaceQuery } from "@/hooks/useIndustrialWorkspaceQuery";
import { useAppRoutes } from "@/lib/demo/routes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import WorkspaceFrame, { EmptyWorkspace } from "./WorkspaceFrame";
import { buildMonthlyCadence } from "@/lib/emissions/monthlyCadence";
import { ledgerComposition } from "@/lib/emissions/ledgerComposition";
import { inventoryOptionLabel, inventoryOptionTitle } from "@/lib/emissions/inventoryOptionLabel";
import {
  accountingMethodLabelVi,
  findingSummaryDetail,
  ghgCategoryLabelVi,
  summarizeGhgFindings,
} from "@/lib/i18n/ghgCodeLabels";
import { assuranceStatusVi, ghgDisclaimerVi, ghgScopeLabelVi, severityVi } from "@/lib/i18n/serverMessagesVi";

const INVENTORY_STATUS_LABEL: Record<string, string> = {
  needs_information: "Thiếu dữ liệu",
  inventory_review_required: "Chờ rà soát",
  approved_for_internal_report: "Đã duyệt nội bộ",
  evidence_review_required: "Rà soát chứng từ",
  rejected: "Bị từ chối",
  superseded: "Đã có bản mới hơn"
};

const fmt = (value: number | null | undefined) =>
  value == null || !Number.isFinite(value)
    ? "Chưa định lượng"
    : (value / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 2 }) + " tCO₂e";

const fmtKg = (value: number | null | undefined) =>
  value == null || !Number.isFinite(value)
    ? "—"
    : value.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + " kgCO₂e";

interface ActivitySnapshotRow {
  scope?: string;
  facilityReference?: string;
  category?: string;
  accountingMethod?: string;
  calculatedCo2eKg?: number;
  [key: string]: unknown;
}

export default function CarbonInsightsClient({
  mode,
  demo = false,
}: {
  mode: "emissions" | "hotspots";
  demo?: boolean;
}) {
  const routes = useAppRoutes();
  const load = useCallback(
    async (): Promise<InventoryView[]> =>
      demo
        ? (await import("@/lib/dashboard/industrialDemoData")).DEMO_INVENTORIES
        : fetchCorporateGhgInventories(),
    [demo]
  );
  const query = useIndustrialWorkspaceQuery(load, demo);
  const [selectedId, setSelectedId] = useState("");
  const [groupBy, setGroupBy] = useState<"facility" | "category">("facility");

  // Emissions ledger states
  const [ledgerScope, setLedgerScope] = useState<"all" | "scope1" | "scope2" | "scope3">("all");
  const [ledgerQuery, setLedgerQuery] = useState("");
  const [copiedHash, setCopiedHash] = useState(false);

  // New Tab & Analysis States
  const [viewTab, setViewTab] = useState<"composition" | "cadence" | "intensity">("composition");
  // No invented default: intensity is shown only after the user enters output.
  const [productionVolume, setProductionVolume] = useState<number>(0);
  const [productionUnit, setProductionUnit] = useState<string>("tấn thành phẩm");
  const [showAiAdvisor, setShowAiAdvisor] = useState(false);

  // Hotspot Analysis & MACC Simulator States
  const [carbonPriceUsd, setCarbonPriceUsd] = useState<number>(25);
  const [hotspotActiveTab, setHotspotActiveTab] = useState<"pareto" | "macc" | "stress" | "bat">("pareto");

  const inventories = useMemo(() => latestInventoryRevisions(query.data || []), [query.data]);
  const inventory = inventories.find((row) => row.id === selectedId) || inventories[0];
  const hotspots = inventory ? inventoryHotspots(inventory, groupBy) : null;

  const maccSimulation = useMemo(() => {
    if (mode !== "hotspots" || !hotspots?.rows?.length) return null;
    return simulateHotspotMaccAndStressTest(hotspots.rows, productionVolume, carbonPriceUsd);
  }, [mode, hotspots, productionVolume, carbonPriceUsd]);

  const hotspotParetoRows = useMemo(() => {
    if (!hotspots?.rows?.length) return [];
    const sorted = [...hotspots.rows].sort((a, b) => b.kg - a.kg);
    let running = 0;
    return sorted.map((row) => {
      const share = hotspots.totalKg > 0 ? (row.kg / hotspots.totalKg) * 100 : 0;
      running += share;
      return {
        label: row.label,
        kg: row.kg,
        sharePercent: share,
        cumulativeSharePercent: Math.min(100, running),
        isParetoCritical: running - share < 80,
      };
    });
  }, [hotspots]);

  const stressScenarios = useMemo(() => {
    if (!maccSimulation) return [];
    const tons = maccSimulation.totalInventoryCo2eTons;
    const reducedTons = maccSimulation.totalPotentialReductionTons;
    const remainingTons = Math.max(0, tons - reducedTons);
    return [
      {
        scenarioName: "Kịch bản 1: 15 USD/tCO₂e (giả định thị trường carbon trong nước giai đoạn đầu)",
        taxPerTonUsd: 15,
        currentAnnualTaxExpenseUsd: maccSimulation.carbonTaxStressTest.vnEtsExposureUsd,
        abatedAnnualTaxExpenseUsd: Math.round(remainingTons * 15),
        annualTaxSavedUsd: Math.round(reducedTons * 15),
      },
      {
        scenarioName: "Kịch bản 2: mức giá bạn chọn",
        taxPerTonUsd: carbonPriceUsd,
        currentAnnualTaxExpenseUsd: maccSimulation.carbonTaxStressTest.euCbamExposureUsd,
        abatedAnnualTaxExpenseUsd: Math.round(remainingTons * carbonPriceUsd),
        annualTaxSavedUsd: Math.round(reducedTons * carbonPriceUsd),
      },
      {
        scenarioName: "Kịch bản 3: 85 USD/tCO₂e (gần mức giá EU ETS)",
        taxPerTonUsd: 85,
        currentAnnualTaxExpenseUsd: Math.round(tons * 85),
        abatedAnnualTaxExpenseUsd: Math.round(remainingTons * 85),
        annualTaxSavedUsd: Math.round(reducedTons * 85),
      },
      {
        scenarioName: "Kịch bản 4: 120 USD/tCO₂e (kịch bản tham vọng cao)",
        taxPerTonUsd: 120,
        currentAnnualTaxExpenseUsd: maccSimulation.carbonTaxStressTest.highAmbitionExposureUsd,
        abatedAnnualTaxExpenseUsd: Math.round(remainingTons * 120),
        annualTaxSavedUsd: Math.round(reducedTons * 120),
      },
    ];
  }, [maccSimulation, carbonPriceUsd]);

  const batBenchmarksList = useMemo(() => [
    {
      category: "Lò hơi nhiệt công nghiệp",
      actualIntensity: "220–280 kgCO₂e / tấn hơi",
      batIntensity: "≤ 45 kgCO₂e / tấn hơi (Biomass/Thu hồi)",
      gapPercent: 80,
      batSource: "IFC EHS Guidelines (BAT benchmark lò hơi công nghiệp)",
    },
    {
      category: "Suất tiêu hao điện lò điện hồ quang (EAF)",
      actualIntensity: "520–560 kWh / tấn thép lỏng",
      batIntensity: "≤ 400 kWh / tấn (nạp liệu nóng, biến tần VFD, động cơ IE4)",
      gapPercent: 28,
      batSource: "EU BREF Iron & Steel (Best Available Techniques)",
    },
    {
      category: "Môi chất lạnh Chiller làm mát",
      actualIntensity: "R-22 / R-134a (GWP 1,430–1,810)",
      batIntensity: "R-32 / NH₃ tự nhiên (GWP ≤ 675)",
      gapPercent: 62,
      batSource: "Kigali Amendment & Nghị định 06/2022/NĐ-CP",
    },
    {
      category: "Logistics kho bãi & vận chuyển",
      actualIntensity: "Xe nâng dầu Diesel (12.4 kgCO₂e/giờ)",
      batIntensity: "Xe nâng điện Li-ion (0.8 kgCO₂e/giờ)",
      gapPercent: 93,
      batSource: "Quyết định 876/QĐ-TTg Chuyển đổi Năng lượng Xanh",
    },
  ], []);

  // Find previous inventory revision or period for trend comparison
  const previousInventory = useMemo(() => {
    if (!inventory) return null;
    const currentIdx = inventories.findIndex((row) => row.id === inventory.id);
    return currentIdx >= 0 && currentIdx + 1 < inventories.length ? inventories[currentIdx + 1] : null;
  }, [inventories, inventory]);

  const calcDelta = useCallback((curr: number | null | undefined, prev: number | null | undefined) => {
    if (curr == null || prev == null || prev === 0 || !Number.isFinite(curr) || !Number.isFinite(prev)) return null;
    return ((curr - prev) / prev) * 100;
  }, []);

  // Một cách tính dùng chung cho thẻ KPI, thanh phân bổ và bảng hoạt động: mẫu số = tổng các dòng được tính
  // (Scope 1, Scope 2 theo vị trí, Scope 3) → tỷ trọng các dòng cộng đúng 100%. Scope 3 không cộng vào Scope 1 + 2.
  const findingSummary = useMemo(
    () => summarizeGhgFindings(inventory?.result.findings, (inventory?.activitySnapshot || []) as Array<{ sourceReference?: string }>),
    [inventory],
  );
  const composition = useMemo(
    () => ledgerComposition(inventory?.result.totals, (inventory?.activitySnapshot || []) as ActivitySnapshotRow[]),
    [inventory]
  );
  const totalQuantifiedKg = composition.ledgerTotalKg;
  const s1Share = composition.scope1Share;
  const s2LocShare = composition.scope2LocationShare;
  const s3Share = composition.scope3Share;

  // Monthly emissions from the inventory's own activity rows (billing month).
  const cadence = useMemo(() => {
    if (!inventory) return { points: [], undatedTons: 0 };
    return buildMonthlyCadence(
      (inventory.activitySnapshot || []) as ActivitySnapshotRow[],
      inventory.reportingPeriodStart,
      inventory.reportingPeriodEnd
    );
  }, [inventory]);
  const monthlyCadence = cadence.points;

  // Carbon Intensity & Benchmark Analytics
  const intensityData = useMemo(() => {
    if (!inventory) return null;
    const totalTons = totalQuantifiedKg / 1000;
    const hasVolume = productionVolume > 0;
    const intensity = hasVolume ? totalQuantifiedKg / productionVolume : 0; // kgCO2e / unit

    return {
      hasVolume,
      totalTons,
      intensity: Number(intensity.toFixed(2)),
      intensityTons: Number((intensity / 1000).toFixed(4)),
    };
  }, [inventory, totalQuantifiedKg, productionVolume]);

  // AI Decarbonization Assistant Insights
  const aiAdvisory = useMemo(() => {
    if (!inventory) return null;
    const s1 = inventory.result.totals.scope1KgCo2e || 0;
    const s2 = inventory.result.totals.scope2LocationBasedKgCo2e || 0;
    const s3 = inventory.result.totals.scope3KgCo2e || 0;

    let primaryScope = "Scope 2 (Gián tiếp từ điện lưới)";
    let primaryShare = s2LocShare;
    let recommendations: Array<{
      title: string;
      category: string;
      reductionPotential: string;
      capexTier: "Thấp" | "Trung bình" | "Cao";
      paybackPeriod: string;
      rationale: string;
    }> = [];

    if (s1 >= s2 && s1 >= s3) {
      primaryScope = "Scope 1 (Đốt nhiên liệu trực tiếp & Quá trình)";
      primaryShare = s1Share;
      recommendations = [
        {
          title: "Chuyển đổi Lò hơi Than sang Sinh khối (Biomass / Viên nén gỗ)",
          category: "Chuyển dịch Nhiên liệu",
          reductionPotential: "Giảm 65 - 80% Scope 1 lò hơi",
          capexTier: "Trung bình",
          paybackPeriod: "2.5 - 3.5 năm",
          rationale: "CO₂ sinh học từ sinh khối được báo cáo riêng ngoài Scope 1 theo GHG Protocol; cần nguồn viên nén/trấu bền vững có chứng nhận.",
        },
        {
          title: "Hệ thống Tận dụng Nhiệt thải Flue Gas (Waste Heat Recovery - WHR)",
          category: "Hiệu quả Năng lượng",
          reductionPotential: "Cắt giảm 12 - 18% nhiên liệu nung",
          capexTier: "Cao",
          paybackPeriod: "3.8 năm",
          rationale: "Tái tuần hoàn nhiệt khói thải tiền gia nhiệt cho nước cấp lò hơi và khí sấy nguyên liệu.",
        },
        {
          title: "Chương trình Giám sát Rò rỉ Môi chất Lạnh & Thay thế Gas R32/R290",
          category: "Quản trị Fugitive",
          reductionPotential: "Loại trừ 100% rò rỉ GWP cao",
          capexTier: "Thấp",
          paybackPeriod: "Ngay lập tức",
          rationale: "Giảm hao hụt môi chất lạnh ở chiller, điều hòa nhà xưởng và trạm làm mát.",
        },
      ];
    } else if (s2 >= s1 && s2 >= s3) {
      primaryScope = "Scope 2 (Điện lưới truyền tải EVN)";
      primaryShare = s2LocShare;
      recommendations = [
        {
          title: "Lắp đặt Điện mặt trời Áp mái Nhà xưởng Tự dùng (Rooftop Solar PV)",
          category: "Năng lượng Tái tạo On-site",
          reductionPotential: "Cắt giảm 25 - 35% điện năng tiêu thụ",
          capexTier: "Trung bình",
          paybackPeriod: "4.0 - 4.5 năm",
          rationale: "Tận dụng mái nhà xưởng và kho để tự sản xuất điện, giảm lượng điện lưới phải mua.",
        },
        {
          title: "Ký kết Cơ chế Mua bán điện Trực tiếp (DPPA) hoặc Hợp đồng I-REC",
          category: "Hợp đồng Thị trường Market-based",
          reductionPotential: "Triệt tiêu tới 60% Scope 2 Market-based",
          capexTier: "Thấp",
          paybackPeriod: "Lợi ích dòng tiền tức thì",
          rationale: "Nghị định 80/2024/NĐ-CP cho phép mua điện trực tiếp từ nhà máy điện gió/mặt trời (DPPA); chỉ giảm Scope 2 theo phương pháp market-based khi có hợp đồng và chứng từ hợp lệ.",
        },
        {
          title: "Tối ưu hóa Hệ thống Động cơ Biến tần (VFD) & Máy nén khí IE4",
          category: "Hiệu suất Thiết bị",
          reductionPotential: "Tiết kiệm 8 - 14% tổng kWh điện",
          capexTier: "Trung bình",
          paybackPeriod: "1.8 năm",
          rationale: "Khắc phục tổn thất chạy không tải và áp suất dư thừa trong hệ thống khí nén công nghiệp.",
        },
      ];
    } else {
      primaryScope = "Scope 3 (Chuỗi cung ứng & Nguyên vật liệu)";
      primaryShare = s3Share;
      recommendations = [
        {
          title: "Chương trình Yêu cầu Dữ liệu Phát thải Nhà cung ứng Cấp 1 (Tier-1 Primary Data)",
          category: "Chuỗi Cung ứng Bền vững",
          reductionPotential: "Thay thế 70% hệ số thứ cấp bằng dữ liệu đo",
          capexTier: "Thấp",
          paybackPeriod: "Cải thiện ngay độ chính xác DQL",
          rationale: "Giảm hệ số phạt bất định (uncertainty penalty) khi lập hồ sơ kiểm kê CBAM và ISO 14064-1.",
        },
        {
          title: "Chuyển đổi Nguyên liệu Tái chế (Recycled Content / Circular Fibers)",
          category: "Thiết kế Sinh thái",
          reductionPotential: "Cắt giảm 30 - 45% phát thải đầu vào",
          capexTier: "Trung bình",
          paybackPeriod: "Gia tăng giá trị bán sản phẩm xanh",
          rationale: "Sử dụng sợi bông tái chế hoặc hạt nhựa PCR giảm đáng kể vết carbon embodied carbon.",
        },
        {
          title: "Tối ưu hóa Tuyến Vận chuyển Đa phương thức (Đường sắt & Thủy nội địa)",
          category: "Logistics Xanh",
          reductionPotential: "Giảm 40% phát thải vận chuyển đường bộ",
          capexTier: "Thấp",
          paybackPeriod: "Tiết kiệm chi phí cước 15%",
          rationale: "Chuyển đổi từ xe tải diesel đường dài sang đường thủy nội địa từ cụm công nghiệp ra cảng xuất khẩu.",
        },
      ];
    }

    return {
      primaryScope,
      primaryShare: primaryShare.toFixed(1),
      recommendations,
    };
  }, [inventory, s1Share, s2LocShare, s3Share]);

  // Filtered Activity Snapshot rows
  const activityRows = useMemo(() => {
    if (!inventory?.activitySnapshot) return [];
    return (inventory.activitySnapshot as ActivitySnapshotRow[]).filter((row) => {
      if (ledgerScope !== "all" && row.scope !== ledgerScope) return false;
      if (ledgerQuery.trim()) {
        const q = ledgerQuery.toLowerCase();
        const facility = String(row.facilityReference || "").toLowerCase();
        const category = `${row.category || ""} ${ghgCategoryLabelVi(row.category)}`.toLowerCase();
        const method = `${row.accountingMethod || ""} ${accountingMethodLabelVi(row.accountingMethod)}`.toLowerCase();
        if (!facility.includes(q) && !category.includes(q) && !method.includes(q)) return false;
      }
      return true;
    });
  }, [inventory?.activitySnapshot, ledgerScope, ledgerQuery]);

  const copyHash = () => {
    if (!inventory?.resultSha256) return;
    void navigator.clipboard.writeText(inventory.resultSha256);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2200);
  };

  const download = () => {
    if (!inventory) return;
    if (mode === "hotspots") {
      const rows = [
        ["Nguồn", "kgCO2e", "Inventory", "Revision", "Kỳ bắt đầu", "Kỳ kết thúc"],
        ...hotspots!.rows.map((row) => [
          row.label,
          row.kg,
          inventory.inventoryReference,
          inventory.revision,
          inventory.reportingPeriodStart,
          inventory.reportingPeriodEnd,
        ]),
      ];
      const url = URL.createObjectURL(new Blob([csvText(rows)], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${mode}-inventory-${inventory.id.replace(/[^a-zA-Z0-9-]/g, "")}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      return;
    }

    // Comprehensive audit-ready CSV for emissions mode
    const summaryRows = [
      ["BÁO CÁO PHÁT THẢI DOANH NGHIỆP - INVENTORY VÀ NGUỒN HOẠT ĐỘNG"],
      ["Inventory Reference", inventory.inventoryReference],
      ["Revision", inventory.revision],
      ["Kỳ báo cáo", `${inventory.reportingPeriodStart} đến ${inventory.reportingPeriodEnd}`],
      ["Trạng thái kiểm kê", INVENTORY_STATUS_LABEL[inventory.inventoryStatus] || inventory.inventoryStatus],
      ["Mức bảo chứng (Assurance)", assuranceStatusVi(inventory.result.assuranceStatus)],
      ["Phạm vi kiểm kê", ghgScopeLabelVi(inventory.result.inventoryScopeLabel)],
      ["Mã băm toàn vẹn (Result SHA-256)", inventory.resultSha256],
      [],
      ["TỔNG HỢP PHÁT THẢI THEO PHẠM VI", "kgCO2e", "tCO2e"],
      ["Scope 1 · Phát thải trực tiếp", inventory.result.totals.scope1KgCo2e, inventory.result.totals.scope1KgCo2e / 1000],
      ["Scope 2 · Location-based", inventory.result.totals.scope2LocationBasedKgCo2e, inventory.result.totals.scope2LocationBasedKgCo2e / 1000],
      ["Scope 2 · Market-based", inventory.result.totals.scope2MarketBasedKgCo2e ?? "Chưa áp dụng", inventory.result.totals.scope2MarketBasedKgCo2e != null ? inventory.result.totals.scope2MarketBasedKgCo2e / 1000 : "N/A"],
      ["Scope 3 · Chuỗi giá trị", inventory.result.totals.scope3KgCo2e ?? 0, (inventory.result.totals.scope3KgCo2e ?? 0) / 1000],
      ["Tổng phát thải gộp (Scope 1 + Scope 2 Location)", inventory.result.totals.grossScope1AndLocationScope2KgCo2e, inventory.result.totals.grossScope1AndLocationScope2KgCo2e / 1000],
      ["Phát thải sinh học (Biogenic CO2)", inventory.result.totals.biogenicCo2Kg ?? 0, (inventory.result.totals.biogenicCo2Kg ?? 0) / 1000],
      ["Hấp thụ / Bù trừ đã nghỉ hưu", inventory.result.totals.offsetsRetiredKgCo2e ?? 0, (inventory.result.totals.offsetsRetiredKgCo2e ?? 0) / 1000],
      [],
      ["SỔ KÊ NGUỒN PHÁT THẢI CHI TIẾT (ACTIVITY EMISSION LEDGER)"],
      ["Phạm vi (Scope)", "Cơ sở (Facility)", "Hạng mục (Category)", "Phương pháp (Method)", "Phát thải (kgCO2e)", "Phát thải (tCO2e)"],
      ...(inventory.activitySnapshot as ActivitySnapshotRow[]).map((source) => [
        source.scope || "",
        source.facilityReference || "",
        ghgCategoryLabelVi(source.category),
        accountingMethodLabelVi(source.accountingMethod),
        source.calculatedCo2eKg ?? 0,
        typeof source.calculatedCo2eKg === "number" ? source.calculatedCo2eKg / 1000 : 0,
      ]),
    ];
    const url = URL.createObjectURL(new Blob([csvText(summaryRows)], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `emissions-ledger-${inventory.inventoryReference}-v${inventory.revision}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved_for_internal_report":
        return <Badge className="bg-emerald-600 text-white hover:bg-emerald-700 gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Đã duyệt nội bộ</Badge>;
      case "inventory_review_required":
        return <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300/50 gap-1"><AlertTriangle className="h-3.5 w-3.5" /> Chờ rà soát</Badge>;
      case "evidence_review_required":
        return <Badge variant="secondary" className="bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300 border border-orange-300/50 gap-1"><AlertTriangle className="h-3.5 w-3.5" /> Rà soát chứng từ</Badge>;
      case "needs_information":
        return <Badge variant="destructive" className="gap-1"><AlertOctagon className="h-3.5 w-3.5" /> Thiếu dữ liệu</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <WorkspaceFrame
      title={mode === "emissions" ? "Phát thải" : "Điểm nóng phát thải"}
      description="Phân tích snapshot kiểm kê đã lưu theo kỳ và phiên bản. Mỗi lần xem dùng một inventory; không cộng các kỳ hoặc các bản sửa trùng nhau."
      demo={demo}
      loading={query.loading}
      error={query.error}
      reload={() => void query.reload()}
    >
      {!inventory ? (
        <EmptyWorkspace>
          Chưa có snapshot kiểm kê để phân tích.{" "}
          <Link className="text-primary underline" href={routes.toAppPath("/reports")}>
            Mở Báo cáo
          </Link>{" "}
          để chuẩn bị inventory. Dữ liệu hoạt động chưa được tính không được coi là phát thải bằng 0.
        </EmptyWorkspace>
      ) : (
        <>
          {/* Controls Bar */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3 lg:flex-nowrap">
            <label className="min-w-0 flex-1 text-xs font-medium sm:min-w-[16rem] sm:text-sm">
              Inventory và kỳ báo cáo
              <select
                aria-label="Chọn inventory"
                value={inventory.id}
                onChange={(event) => setSelectedId(event.target.value)}
                title={inventoryOptionTitle(inventory)}
                className="mt-1.5 block w-full truncate whitespace-nowrap rounded-lg border border-input bg-background px-2.5 py-2 text-xs sm:mt-2 sm:p-3 sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {inventories.map((row) => (
                  <option key={row.id} value={row.id} title={inventoryOptionTitle(row)}>
                    {inventoryOptionLabel(row)}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
              <Button variant="outline" size="sm" className="h-8 text-xs sm:h-9 sm:text-sm" onClick={download}>
                <Download className="mr-1.5 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4" />
                Xuất CSV
              </Button>
              {mode === "emissions" && (
                <Button variant="secondary" size="sm" className="h-8 text-xs sm:h-9 sm:text-sm" asChild>
                  <Link href={routes.toAppPath("/reports")}>
                    <FileCheck2 className="mr-1.5 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4" />
                    Quản lý báo cáo
                  </Link>
                </Button>
              )}
            </div>
          </div>

          {/* Audit & Integrity Header Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border/80 bg-card/60 p-3.5 text-xs text-muted-foreground shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-foreground">Trạng thái kiểm kê:</span>
              {getStatusBadge(inventory.inventoryStatus)}
              <Badge variant="outline" className="gap-1 border-border/80">
                <ShieldCheck className="h-3 w-3 text-primary" />
                {assuranceStatusVi(inventory.result.assuranceStatus)}
              </Badge>
              <Badge variant="outline" className="gap-1 border-border/80">
                <Layers className="h-3 w-3 text-muted-foreground" />
                {ghgScopeLabelVi(inventory.result.inventoryScopeLabel)}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-muted-foreground">
                SHA-256: {inventory.resultSha256.slice(0, 12)}…
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                onClick={copyHash}
                title="Sao chép toàn bộ mã băm Result SHA-256"
              >
                {copiedHash ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-emerald-500 font-medium">Đã chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Sao chép</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {mode === "emissions" ? (
            <div className="space-y-6">
              {/* Gross Emissions & Key Metrics Overview */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* Scope 1 */}
                {(() => {
                  const s1Val = inventory.result.totals.scope1KgCo2e;
                  const prevS1 = previousInventory?.result.totals.scope1KgCo2e;
                  const delta = calcDelta(s1Val, prevS1);
                  const sourcesCount = (inventory.activitySnapshot as ActivitySnapshotRow[]).filter((r) => r.scope === "scope1").length;
                  return (
                    <section className="relative overflow-hidden rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Flame className="h-4 w-4 shrink-0 text-amber-500" />
                          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Scope 1 · Phát thải trực tiếp
                          </h2>
                        </div>
                        {delta !== null ? (
                          <span
                            className={`inline-flex shrink-0 items-center rounded-full bg-muted/60 px-1.5 py-0.5 text-[11px] font-medium ${
                              delta <= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {delta <= 0 ? <TrendingDown className="mr-0.5 h-3 w-3" /> : <TrendingUp className="mr-0.5 h-3 w-3" />}
                            {delta > 0 ? "+" : ""}
                            {delta.toFixed(1)}%
                          </span>
                        ) : previousInventory ? (
                          <span className="text-[11px] text-muted-foreground">Kỳ gốc</span>
                        ) : null}
                      </div>
                      <p className="mt-3 text-2xl font-bold text-foreground">{fmt(s1Val)}</p>
                      <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{fmtKg(s1Val)}</p>
                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Tỷ trọng: <strong>{s1Share.toFixed(1)}%</strong></span>
                        <span>{sourcesCount} nguồn hoạt động</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-amber-500" style={{ width: `${s1Share}%` }} />
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                        Đốt nhiên liệu tại chỗ, rò rỉ môi chất lạnh, quá trình sản xuất.
                      </p>
                    </section>
                  );
                })()}

                {/* Scope 2 Location-based */}
                {(() => {
                  const s2Val = inventory.result.totals.scope2LocationBasedKgCo2e;
                  const prevS2 = previousInventory?.result.totals.scope2LocationBasedKgCo2e;
                  const delta = calcDelta(s2Val, prevS2);
                  const sourcesCount = (inventory.activitySnapshot as ActivitySnapshotRow[]).filter((r) => r.scope === "scope2").length;
                  return (
                    <section className="relative overflow-hidden rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Zap className="h-4 w-4 shrink-0 text-sky-500" />
                          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Scope 2 · Location-based
                          </h2>
                        </div>
                        {delta !== null ? (
                          <span
                            className={`inline-flex shrink-0 items-center rounded-full bg-muted/60 px-1.5 py-0.5 text-[11px] font-medium ${
                              delta <= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {delta <= 0 ? <TrendingDown className="mr-0.5 h-3 w-3" /> : <TrendingUp className="mr-0.5 h-3 w-3" />}
                            {delta > 0 ? "+" : ""}
                            {delta.toFixed(1)}%
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-3 text-2xl font-bold text-foreground">{fmt(s2Val)}</p>
                      <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{fmtKg(s2Val)}</p>
                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Tỷ trọng: <strong>{s2LocShare.toFixed(1)}%</strong></span>
                        <span>{sourcesCount} nguồn điện lưới</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-sky-500" style={{ width: `${s2LocShare}%` }} />
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                        Điện lưới tính theo hệ số lưới điện quốc gia (EVN / MoNRE).
                      </p>
                    </section>
                  );
                })()}

                {/* Scope 2 Market-based */}
                {(() => {
                  const s2mVal = inventory.result.totals.scope2MarketBasedKgCo2e;
                  const s2locVal = inventory.result.totals.scope2LocationBasedKgCo2e;
                  const hasMarket = s2mVal != null && Number.isFinite(s2mVal);
                  const diff = hasMarket ? s2mVal - s2locVal : null;
                  return (
                    <section className="relative overflow-hidden rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Leaf className="h-4 w-4 text-emerald-500" />
                          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Scope 2 · Market-based
                          </h2>
                        </div>
                        {hasMarket ? (
                          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                            {diff !== null && diff < 0 ? `Giảm ${(-diff / 1000).toFixed(2)} tCO₂e` : "Đã hạch toán"}
                          </span>
                        ) : (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                            Chưa có I-REC/PPA
                          </span>
                        )}
                      </div>
                      <p className="mt-3 text-2xl font-bold text-foreground">
                        {hasMarket ? fmt(s2mVal) : "Chưa áp dụng"}
                      </p>
                      <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                        {hasMarket ? fmtKg(s2mVal) : "Không có hợp đồng năng lượng sạch"}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Phương pháp: <strong>Hợp đồng thị trường</strong></span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: hasMarket ? `${Math.min(100, (s2mVal / (s2locVal || 1)) * 100)}%` : "0%" }}
                        />
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                        Hợp đồng mua bán điện DPPA hoặc chứng chỉ I-REC có kiểm toán.
                      </p>
                    </section>
                  );
                })()}

                {/* Scope 3 */}
                {(() => {
                  const s3Val = composition.scope3Kg;
                  const prevS3 = previousInventory?.result.totals.scope3KgCo2e;
                  const delta = calcDelta(s3Val, prevS3);
                  const sourcesCount = (inventory.activitySnapshot as ActivitySnapshotRow[]).filter((r) => r.scope === "scope3").length;
                  return (
                    <section className="relative overflow-hidden rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Truck className="h-4 w-4 text-purple-500" />
                          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Scope 3 · Chuỗi giá trị
                          </h2>
                        </div>
                        {delta !== null ? (
                          <span
                            className={`inline-flex items-center text-[11px] font-medium ${
                              delta <= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {delta <= 0 ? <TrendingDown className="mr-0.5 h-3 w-3" /> : <TrendingUp className="mr-0.5 h-3 w-3" />}
                            {delta > 0 ? "+" : ""}
                            {delta.toFixed(1)}%
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-3 text-2xl font-bold text-foreground">{fmt(s3Val)}</p>
                      <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{fmtKg(s3Val)}</p>
                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Tỷ trọng: <strong>{s3Share.toFixed(1)}%</strong></span>
                        <span>{sourcesCount} nguồn chuỗi giá trị</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-purple-500" style={{ width: `${s3Share}%` }} />
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                        {composition.scope3OutsideClaim
                          ? "Có dữ liệu Scope 3 nhưng bản kiểm kê khai “Không gồm Scope 3”: chỉ để tham khảo, không cộng vào tổng Scope 1 + 2."
                          : "Nguyên vật liệu, vận chuyển thượng/hạ nguồn, xử lý chất thải. Báo cáo riêng, không cộng vào tổng Scope 1 + 2."}
                      </p>
                    </section>
                  );
                })()}
              </div>

              {/* Analysis Mode Switcher Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-3">
                <div className="flex items-center rounded-lg border border-input bg-muted/40 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setViewTab("composition")}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                      viewTab === "composition"
                        ? "bg-background text-foreground shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Cơ cấu Scope
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewTab("cadence")}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                      viewTab === "cadence"
                        ? "bg-background text-foreground shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    Theo tháng
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewTab("intensity")}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors ${
                      viewTab === "intensity"
                        ? "bg-background text-foreground shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Target className="h-3.5 w-3.5" />
                    Cường độ
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={showAiAdvisor ? "secondary" : "outline"}
                    className="h-8 text-xs gap-1.5"
                    onClick={() => setShowAiAdvisor(!showAiAdvisor)}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    {showAiAdvisor ? "Ẩn gợi ý BAT" : "Gợi ý BAT tham khảo"}
                  </Button>
                </div>
              </div>

              {/* TAB 1: Composition */}
              {viewTab === "composition" && (
                <div className="grid gap-4 lg:grid-cols-3">
                  {/* Stacked Composition Bar */}
                  <section className="rounded-xl border border-border bg-card p-5 lg:col-span-2 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-foreground">Cơ cấu phát thải tổng hợp</h3>
                        <p className="text-xs text-muted-foreground">
                          Phân bổ tỷ trọng theo Scope 1, Scope 2 (Location-based) và Scope 3
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-muted-foreground">Tổng định lượng:</span>
                        <p className="text-base font-bold text-foreground">{fmt(totalQuantifiedKg)}</p>
                      </div>
                    </div>

                    {/* Multi-segment stacked bar */}
                    <div className="mt-4">
                      <div className="h-4 w-full overflow-hidden rounded-full bg-muted flex p-0.5 gap-1">
                        {s1Share > 0 && (
                          <div
                            className="h-full rounded-l-full bg-amber-500 transition-all duration-300"
                            style={{ width: `${s1Share}%` }}
                            title={`Scope 1: ${s1Share.toFixed(1)}%`}
                          />
                        )}
                        {s2LocShare > 0 && (
                          <div
                            className="h-full bg-sky-500 transition-all duration-300"
                            style={{ width: `${s2LocShare}%` }}
                            title={`Scope 2 Location: ${s2LocShare.toFixed(1)}%`}
                          />
                        )}
                        {s3Share > 0 && (
                          <div
                            className="h-full rounded-r-full bg-purple-500 transition-all duration-300"
                            style={{ width: `${s3Share}%` }}
                            title={`Scope 3: ${s3Share.toFixed(1)}%`}
                          />
                        )}
                      </div>

                      {/* Legend */}
                      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border/60">
                        <div className="flex items-start gap-2">
                          <span className="mt-1 h-3 w-3 rounded-full bg-amber-500 shrink-0" />
                          <div>
                            <p className="text-xs font-medium text-foreground">Scope 1 (Trực tiếp)</p>
                            <p className="text-sm font-semibold">{s1Share.toFixed(1)}%</p>
                            <p className="text-[11px] text-muted-foreground">{fmt(inventory.result.totals.scope1KgCo2e)}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="mt-1 h-3 w-3 rounded-full bg-sky-500 shrink-0" />
                          <div>
                            <p className="text-xs font-medium text-foreground">Scope 2 (Location-based)</p>
                            <p className="text-sm font-semibold">{s2LocShare.toFixed(1)}%</p>
                            <p className="text-[11px] text-muted-foreground">{fmt(inventory.result.totals.scope2LocationBasedKgCo2e)}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="mt-1 h-3 w-3 rounded-full bg-purple-500 shrink-0" />
                          <div>
                            <p className="text-xs font-medium text-foreground">Scope 3 (Chuỗi giá trị)</p>
                            <p className="text-sm font-semibold">{s3Share.toFixed(1)}%</p>
                            <p className="text-[11px] text-muted-foreground">{fmt(composition.scope3Kg)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Dual-Reporting Scope 2 Assessment */}
                  <section className="rounded-xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-primary">
                        <Scale className="h-4 w-4" />
                        <h3 className="font-semibold text-foreground">Đánh giá Hạch toán kép Scope 2</h3>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Chuẩn mực GHG Protocol yêu cầu trình bày cả 2 phương pháp song song.
                      </p>
                      <div className="mt-4 space-y-2.5 rounded-lg border border-border/70 bg-muted/20 p-3 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Hệ số lưới (Location-based):</span>
                          <strong className="text-foreground">{fmt(inventory.result.totals.scope2LocationBasedKgCo2e)}</strong>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Hợp đồng sạch (Market-based):</span>
                          <strong className="text-foreground">
                            {inventory.result.totals.scope2MarketBasedKgCo2e != null
                              ? fmt(inventory.result.totals.scope2MarketBasedKgCo2e)
                              : "Chưa kích hoạt"}
                          </strong>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 rounded-lg bg-primary/5 p-3 text-[11px] leading-relaxed text-muted-foreground border border-primary/10">
                      💡 <strong>Khuyến nghị:</strong> Áp dụng chứng chỉ I-REC hoặc Hợp đồng mua bán điện trực tiếp (DPPA) để báo cáo Scope 2 theo phương pháp market-based (location-based vẫn phải công bố song song).
                    </div>
                  </section>
                </div>
              )}

              {/* TAB 2: Operating Cadence (12-month profile) */}
              {viewTab === "cadence" && (
                <section className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-foreground">Phát thải theo tháng trong kỳ kiểm kê</h3>
                      <p className="text-xs text-muted-foreground">
                        Cộng theo tháng hóa đơn của từng nguồn hoạt động trong inventory; tháng không có dữ liệu hiển thị 0.
                        {cadence.undatedTons > 0 ?
                        ` ${cadence.undatedTons.toLocaleString("vi-VN")} tCO₂e từ nguồn không có tháng hóa đơn không được chia vào các tháng.` :
                        ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Scope 1 (tCO₂e)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Scope 2 (tCO₂e)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-full bg-purple-500" /> Scope 3 (tCO₂e)
                      </span>
                    </div>
                  </div>

                  {/* Recharts Area Chart */}
                  <div className="h-[280px] w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 200 }}>
                      <AreaChart data={monthlyCadence} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="s1Grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="s2Grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="s3Grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#a855f7" stopOpacity={0.8} />
                            <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" tickLine={false} stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis tickLine={false} stroke="hsl(var(--muted-foreground))" fontSize={12} unit=" t" />
                        <RechartsTooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            borderColor: "hsl(var(--border))",
                            borderRadius: "8px",
                            fontSize: "12px",
                          }}
                        />
                        <Area type="monotone" dataKey="scope1" stackId="1" stroke="#f59e0b" fillOpacity={1} fill="url(#s1Grad)" name="Scope 1" />
                        <Area type="monotone" dataKey="scope2" stackId="1" stroke="#0ea5e9" fillOpacity={1} fill="url(#s2Grad)" name="Scope 2" />
                        <Area type="monotone" dataKey="scope3" stackId="1" stroke="#a855f7" fillOpacity={1} fill="url(#s3Grad)" name="Scope 3" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                </section>
              )}

              {/* TAB 3: Intensity & Benchmarking */}
              {viewTab === "intensity" && intensityData && (
                <section className="rounded-xl border border-border bg-card p-5 shadow-xs space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-foreground">Cường độ phát thải trên đơn vị sản lượng</h3>
                      <p className="text-xs text-muted-foreground">
                        Tổng phát thải của inventory chia cho sản lượng kỳ bạn nhập (kgCO₂e/đơn vị).
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-muted-foreground">Sản lượng kỳ này:</label>
                      <Input
                        type="number"
                        min="0"
                        placeholder="Nhập"
                        value={productionVolume > 0 ? productionVolume : ""}
                        onChange={(e) => setProductionVolume(Math.max(0, Number(e.target.value) || 0))}
                        className="h-8 w-24 text-xs font-semibold"
                      />
                      <select
                        aria-label="Đơn vị sản lượng"
                        value={productionUnit}
                        onChange={(e) => setProductionUnit(e.target.value)}
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      >
                        <option value="tấn thành phẩm">tấn thành phẩm</option>
                        <option value="1.000 m vải">1.000 m vải</option>
                        <option value="1.000 sản phẩm">1.000 sản phẩm</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                      <div className="flex items-center justify-between text-xs font-medium text-primary">
                        <span>Cường độ hiện tại của doanh nghiệp</span>
                        <Target className="h-4 w-4" />
                      </div>
                      {intensityData.hasVolume ?
                      <>
                          <p className="mt-2 text-2xl font-bold text-foreground">
                            {intensityData.intensity.toLocaleString("vi-VN")} <span className="text-sm font-normal text-muted-foreground">kgCO₂e / {productionUnit}</span>
                          </p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Tương đương <strong>{intensityData.intensityTons.toLocaleString("vi-VN", { maximumFractionDigits: 3 })}</strong> tCO₂e / {productionUnit} = tổng phát thải kiểm kê ÷ sản lượng kỳ đã nhập
                          </p>
                        </> :
                      <p className="mt-2 text-sm text-muted-foreground">
                          Nhập sản lượng kỳ này để tính cường độ phát thải trên đơn vị sản lượng.
                        </p>
                      }
                    </div>

                    <div className="rounded-xl border border-border bg-muted/20 p-4">
                      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                        <span>Chuẩn BAT / trung bình ngành</span>
                        <Info className="h-4 w-4" />
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Chưa có chuẩn BAT hoặc số trung bình ngành đã xác minh cho ngành và đơn vị sản lượng này, nên hệ thống không so sánh. Xem chi phí carbon theo từng mức giá ở trang Điểm nóng → Mô phỏng giá carbon.
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* AI DECARBONIZATION ADVISORY CARD */}
              {showAiAdvisor && aiAdvisory && (
                <section className="relative overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-br from-card via-card to-primary/5 p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-foreground">Gợi ý giảm phát thải</h3>
                          <Badge variant="outline" className="border-primary/40 text-primary text-[10px]">
                            Theo mẫu · chưa tính riêng cho cơ sở
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Phân tích snapshot kiểm kê phát hiện nguồn phát thải chi phối: <strong className="text-foreground">{aiAdvisory.primaryScope}</strong> ({aiAdvisory.primaryShare}% tổng phát thải)
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Cần chuyên gia đánh giá trước khi áp dụng
                      </span>
                    </div>
                  </div>

                  {/* Recommended Interventions */}
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    {aiAdvisory.recommendations.map((rec, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col justify-between rounded-lg border border-border/80 bg-background/80 p-3.5 transition-all hover:border-primary/40 hover:shadow-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 text-[11px]">
                            <span className="font-semibold uppercase tracking-wider text-primary">
                              {rec.category}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-1.5 py-0 ${
                                rec.capexTier === "Thấp"
                                  ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                                  : rec.capexTier === "Trung bình"
                                  ? "border-amber-500/40 text-amber-600 dark:text-amber-400"
                                  : "border-purple-500/40 text-purple-600 dark:text-purple-400"
                              }`}
                            >
                              CAPEX: {rec.capexTier}
                            </Badge>
                          </div>
                          <h4 className="mt-2 text-xs font-semibold text-foreground leading-snug">
                            {rec.title}
                          </h4>
                          <p className="mt-1.5 text-[11px] text-muted-foreground leading-relaxed">
                            {rec.rationale}
                          </p>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-border/50 text-[11px] flex items-center justify-between">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {rec.reductionPotential}
                          </span>
                          <span className="text-muted-foreground text-[10px]">
                            Hoàn vốn: <strong>{rec.paybackPeriod}</strong>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-muted-foreground">
                    <span>
                      📌 Gợi ý tham khảo theo kỹ thuật tốt nhất hiện có (BAT). Mức giảm và thời gian hoàn vốn là khoảng điển hình, không phải kết quả tính cho cơ sở của bạn.
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <Link
                        href={routes.toAppPath("/report-builder")}
                        className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                      >
                        Phân tích AI từ dữ liệu thật <ArrowRight className="h-3 w-3" />
                      </Link>
                      <Link
                        href={routes.toAppPath("/mitigation-operations")}
                        className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                      >
                        Mô phỏng sáng kiến trong Giảm phát thải <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </section>
              )}

              {/* Detailed Activity Emission Ledger Table */}
              <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-foreground">Sổ kê nguồn phát thải hoạt động (Activity Ledger)</h3>
                    <p className="text-xs text-muted-foreground">
                      Chi tiết từng dòng dữ liệu hoạt động cấu thành snapshot kiểm kê kỳ này ({activityRows.length} nguồn)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Scope Filter Tabs */}
                    <div className="flex items-center rounded-lg border border-input bg-muted/30 p-1 text-xs">
                      {(
                        [
                          ["all", "Tất cả"],
                          ["scope1", "Scope 1"],
                          ["scope2", "Scope 2"],
                          ["scope3", "Scope 3"],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setLedgerScope(key)}
                          className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                            ledgerScope === key
                              ? "bg-background text-foreground shadow-xs font-semibold"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {/* Search Input */}
                    <div className="relative min-w-[200px]">
                      <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                      <Input
                        placeholder="Tìm cơ sở, hạng mục..."
                        value={ledgerQuery}
                        onChange={(e) => setLedgerQuery(e.target.value)}
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Mobile Card List (zero horizontal scroll on < md) */}
                <div className="mt-3 space-y-2 md:hidden">
                  {activityRows.length === 0 ? (
                    <div className="rounded-lg border border-border px-4 py-6 text-center text-xs text-muted-foreground">
                      Không tìm thấy nguồn phát thải nào khớp với bộ lọc hiện tại.
                    </div>
                  ) : (
                    activityRows.map((row, idx) => {
                      const kg = typeof row.calculatedCo2eKg === "number" ? row.calculatedCo2eKg : 0;
                      const share = composition.shareOf(row);
                      const scope = String(row.scope || "");
                      return (
                        <div
                          key={`m-${row.facilityReference}:${row.category}:${idx}`}
                          className="rounded-lg border border-border bg-background/60 p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-medium ${
                                scope === "scope1"
                                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                                  : scope === "scope2"
                                  ? "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300"
                                  : "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300"
                              }`}
                            >
                              {scope === "scope1" ? "Scope 1" : scope === "scope2" ? "Scope 2" : "Scope 3"}
                            </span>
                            <span className="font-semibold text-foreground tabular-nums">
                              {(kg / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 3 })} tCO₂e ({share == null ? "theo thị trường, không tính tỷ trọng" : `${share.toFixed(1)}%`})
                            </span>
                          </div>
                          <p className="font-medium text-foreground">{String(row.facilityReference || "—")}</p>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                            <span className="truncate">{ghgCategoryLabelVi(row.category)}</span>
                            <span className="shrink-0 font-mono">{kg.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} kg</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop Table */}
                <div className="mt-4 hidden overflow-x-auto rounded-lg border border-border md:block">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Phạm vi (Scope)</th>
                        <th className="px-3.5 py-2.5 font-semibold">Cơ sở (Facility)</th>
                        <th className="px-3.5 py-2.5 font-semibold">Hạng mục (Category)</th>
                        <th className="px-3.5 py-2.5 font-semibold">Phương pháp</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">Phát thải (tCO₂e)</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">Khối lượng (kgCO₂e)</th>
                        <th className="px-3.5 py-2.5 font-semibold text-right">Tỷ trọng</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {activityRows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                            Không tìm thấy nguồn phát thải nào khớp với bộ lọc hiện tại.
                          </td>
                        </tr>
                      ) : (
                        activityRows.map((row, idx) => {
                          const kg = typeof row.calculatedCo2eKg === "number" ? row.calculatedCo2eKg : 0;
                          const share = composition.shareOf(row);
                          const scope = String(row.scope || "");
                          return (
                            <tr key={`${row.facilityReference}:${row.category}:${idx}`} className="hover:bg-muted/30">
                              <td className="px-3.5 py-2.5">
                                <span
                                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                    scope === "scope1"
                                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                                      : scope === "scope2"
                                      ? "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300"
                                      : "bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300"
                                  }`}
                                >
                                  {scope === "scope1" ? "Scope 1" : scope === "scope2" ? "Scope 2" : "Scope 3"}
                                </span>
                              </td>
                              <td className="px-3.5 py-2.5 font-medium text-foreground">
                                {String(row.facilityReference || "—")}
                              </td>
                              <td className="px-3.5 py-2.5 text-foreground">
                                {ghgCategoryLabelVi(row.category)}
                              </td>
                              <td className="px-3.5 py-2.5 text-muted-foreground">
                                {accountingMethodLabelVi(row.accountingMethod)}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-semibold text-foreground">
                                {(kg / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 3 })}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-muted-foreground">
                                {kg.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-medium">
                                <div className="flex items-center justify-end gap-1.5">
                                  <span title={share == null ? "Scope 2 theo thị trường: cách tính khác cho cùng lượng điện, không tính vào tỷ trọng" : undefined}>
                                    {share == null ? "—" : `${share.toFixed(1)}%`}
                                  </span>
                                  <div className="h-1.5 w-12 overflow-hidden rounded-full bg-muted">
                                    <div
                                      className={`h-full rounded-full ${
                                        scope === "scope1"
                                          ? "bg-amber-500"
                                          : scope === "scope2"
                                          ? "bg-sky-500"
                                          : "bg-purple-500"
                                      }`}
                                      style={{ width: `${Math.min(100, share ?? 0)}%` }}
                                    />
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {activityRows.length > 0 && (
                      <tfoot className="border-t border-border bg-muted/20 font-semibold text-foreground">
                        <tr>
                          <td colSpan={4} className="px-3.5 py-2.5">
                            Tổng các nguồn lọc được ({activityRows.length} nguồn)
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            {(
                              activityRows.reduce((acc, r) => acc + (typeof r.calculatedCo2eKg === "number" ? r.calculatedCo2eKg : 0), 0) / 1000
                            ).toLocaleString("vi-VN", { maximumFractionDigits: 3 })}{" "}
                            tCO₂e
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono text-xs">
                            {activityRows
                              .reduce((acc, r) => acc + (typeof r.calculatedCo2eKg === "number" ? r.calculatedCo2eKg : 0), 0)
                              .toLocaleString("vi-VN", { maximumFractionDigits: 1 })}{" "}
                            kg
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            {activityRows.reduce((acc, r) => acc + (composition.shareOf(r) ?? 0), 0).toFixed(1)}
                            %
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between text-[11px] text-muted-foreground">
                  <span>
                    Hiển thị <strong>{activityRows.length}</strong> /{" "}
                    {(inventory.activitySnapshot as ActivitySnapshotRow[]).length} nguồn phát sinh
                  </span>
                  <Link
                    href={routes.toAppPath("/activity-data")}
                    className="inline-flex items-center text-primary hover:underline font-medium"
                  >
                    Xem chi tiết dữ liệu hoạt động gốc <ArrowRight className="ml-1 h-3 w-3" />
                  </Link>
                </div>
              </section>

              {/* Dual Scope 2 Note */}
              <div className="rounded-xl border border-border/80 bg-muted/20 p-4 text-xs text-muted-foreground leading-relaxed">
                <span className="font-semibold text-foreground">Ghi chú hạch toán kép (Dual Scope 2 Reporting):</span> Hệ số Location-based phản ánh cường độ lưới điện Việt Nam (MoNRE / EVN). Hệ số Market-based chỉ áp dụng khi doanh nghiệp có hợp đồng PPA hoặc chứng chỉ năng lượng tái tạo (I-REC) có kiểm toán.
              </div>
            </div>
          ) : (
            /* Hotspots Mode */
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <section className="rounded-xl border border-border bg-card p-4">
                  <h3 className="text-xs font-semibold uppercase text-muted-foreground">Điểm nóng phát thải lớn nhất</h3>
                  <p className="mt-2 text-xl font-bold text-primary truncate">{hotspots?.rows[0]?.label || "Chưa xác định"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {hotspots?.rows[0] && hotspots.totalKg > 0
                      ? `${((hotspots.rows[0].kg / hotspots.totalKg) * 100).toFixed(1)}% tổng phát thải`
                      : "Cần thêm dữ liệu"}
                  </p>
                </section>
                <section className="rounded-xl border border-border bg-card p-4">
                  <h3 className="text-xs font-semibold uppercase text-muted-foreground">Độ bao phủ Top 5 Hotspots</h3>
                  <p className="mt-2 text-xl font-bold text-foreground">
                    {hotspots?.rows?.length && hotspots.totalKg > 0
                      ? `${Math.min(
                          100,
                          hotspots.rows.slice(0, 5).reduce((acc, r) => acc + (r.kg / hotspots.totalKg) * 100, 0)
                        ).toFixed(1)}%`
                      : "0%"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">Tập trung nguồn lực giảm thiểu ưu tiên</p>
                </section>
                <section className="rounded-xl border border-border bg-card p-4">
                  <h3 className="text-xs font-semibold uppercase text-muted-foreground">Tổng phát thải phân tích</h3>
                  <p className="mt-2 text-xl font-bold text-foreground">{fmt(hotspots?.totalKg || 0)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {demo ? "Theo kỳ kiểm kê giả định · chưa duyệt" : "Theo kỳ báo cáo đã chốt"}
                  </p>
                </section>
              </div>

              {/* Sub-navigation tabs for Hotspot Analysis */}
              <div className="flex flex-col gap-2 border-b border-border pb-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
                <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:gap-2">
                  <Button
                    type="button"
                    variant={hotspotActiveTab === "pareto" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setHotspotActiveTab("pareto")}
                    className="h-8 justify-start px-2 text-[11px] font-medium sm:justify-center sm:px-3 sm:text-xs"
                  >
                    <BarChart3 className="mr-1 h-3.5 w-3.5 shrink-0 sm:mr-1.5" />
                    <span className="truncate">Pareto 80/20</span>
                  </Button>
                  <Button
                    type="button"
                    variant={hotspotActiveTab === "macc" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setHotspotActiveTab("macc")}
                    className="h-8 justify-start px-2 text-[11px] font-medium sm:justify-center sm:px-3 sm:text-xs"
                  >
                    <Sparkles className="mr-1 h-3.5 w-3.5 shrink-0 text-amber-500 sm:mr-1.5" />
                    <span className="truncate">Mô phỏng MACC</span>
                  </Button>
                  <Button
                    type="button"
                    variant={hotspotActiveTab === "stress" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setHotspotActiveTab("stress")}
                    className="h-8 justify-start px-2 text-[11px] font-medium sm:justify-center sm:px-3 sm:text-xs"
                  >
                    <Scale className="mr-1 h-3.5 w-3.5 shrink-0 sm:mr-1.5" />
                    <span className="truncate">Giá carbon</span>
                  </Button>
                  <Button
                    type="button"
                    variant={hotspotActiveTab === "bat" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setHotspotActiveTab("bat")}
                    className="h-8 justify-start px-2 text-[11px] font-medium sm:justify-center sm:px-3 sm:text-xs"
                  >
                    <Target className="mr-1 h-3.5 w-3.5 shrink-0 sm:mr-1.5" />
                    <span className="truncate">Công nghệ BAT</span>
                  </Button>
                </div>

                {hotspotActiveTab === "pareto" && (
                  <select
                    aria-label="Nhóm hotspot"
                    value={groupBy}
                    onChange={(event) => setGroupBy(event.target.value as typeof groupBy)}
                    className="rounded-lg border border-input bg-background p-1.5 text-xs font-medium"
                  >
                    <option value="facility">Theo cơ sở</option>
                    <option value="category">Theo loại nguồn</option>
                  </select>
                )}
              </div>

              {/* TAB 1: PARETO 80/20 */}
              {hotspotActiveTab === "pareto" && (
                <section className="rounded-xl border border-border bg-card p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-semibold text-foreground">Phân bổ nguồn phát thải & Nguyên lý Pareto 80/20</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Tập trung giảm phát thải tại các nguồn cốt lõi (chiếm 80% phát thải lũy kế) mang lại hiệu quả chi phí cao nhất.
                      </p>
                    </div>
                  </div>

                  {!hotspots?.rows.length ? (
                    <EmptyWorkspace>Snapshot chưa có source line đủ dữ liệu cho phân tích này.</EmptyWorkspace>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {hotspotParetoRows.map((row, idx) => (
                        <div key={row.label} className="rounded-lg border border-border/60 bg-muted/20 p-3">
                          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                                {idx + 1}
                              </span>
                              <span className="font-medium text-foreground">{row.label}</span>
                              {row.isParetoCritical && (
                                <Badge variant="outline" className="border-rose-300 bg-rose-50 text-[11px] font-semibold text-rose-700">
                                  Top 80% Pareto Critical
                                </Badge>
                              )}
                            </div>
                            <div className="text-right">
                              <strong className="text-foreground">{fmt(row.kg)}</strong>
                              <span className="ml-2 text-xs text-muted-foreground">({row.sharePercent.toFixed(1)}%)</span>
                            </div>
                          </div>

                          {/* Individual share bar */}
                          <div className="h-2 overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full transition-all ${
                                row.isParetoCritical ? "bg-rose-500" : "bg-emerald-600"
                              }`}
                              style={{ width: `${Math.min(100, row.sharePercent)}%` }}
                            />
                          </div>

                          <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
                            <span>Phát thải lũy kế: {row.cumulativeSharePercent.toFixed(1)}%</span>
                            {row.cumulativeSharePercent <= 80 ? (
                              <span className="font-medium text-rose-600">Nằm trong vùng ưu tiên can thiệp cao</span>
                            ) : (
                              <span className="text-slate-500">Vùng tác động biên giảm dần</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="mt-5 text-xs leading-5 text-muted-foreground">
                    Dùng Scope 2 location-based, không cộng thêm market-based. {hotspots?.excludedSources || 0} source line ngoài cách hạch toán này hoặc thiếu số định lượng bị loại khỏi biểu đồ.
                  </p>
                </section>
              )}

              {/* TAB 2: AI MACC SIMULATOR */}
              {hotspotActiveTab === "macc" && maccSimulation && (
                <section className="space-y-4">
                  {/* Carbon Price Controller */}
                  <div className="rounded-xl border border-border bg-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-emerald-600" />
                          <h3 className="font-semibold text-foreground">Giả lập Đường cong Chi phí Giảm phát thải Biên (MACC)</h3>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Mô hình hóa chi phí ròng trên mỗi tấn CO₂e cắt giảm cho 5 giải pháp khử carbon trọng yếu của danh mục công nghiệp.
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-medium text-muted-foreground">Giá tín chỉ/thuế carbon:</span>
                        <div className="flex items-center gap-1.5 rounded-lg border border-input bg-background px-3 py-1 font-semibold text-emerald-700">
                          <span>${carbonPriceUsd}</span>
                          <span className="text-xs font-normal text-muted-foreground">/tCO₂e</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted-foreground mr-1">Kịch bản nhanh:</span>
                      {[
                        { label: "Thị trường trong nước giai đoạn đầu ($15/t, giả định)", price: 15 },
                        { label: "Mức cơ sở ($25/t)", price: 25 },
                        { label: "Gần giá EU ETS ($85/t)", price: 85 },
                        { label: "Tham vọng cao ($120/t)", price: 120 },
                      ].map((preset) => (
                        <Button
                          key={preset.price}
                          type="button"
                          variant={carbonPriceUsd === preset.price ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCarbonPriceUsd(preset.price)}
                          className="h-7 text-xs"
                        >
                          {preset.label}
                        </Button>
                      ))}
                    </div>

                    <div className="mt-3">
                      <input
                        type="range"
                        min="10"
                        max="150"
                        step="5"
                        value={carbonPriceUsd}
                        onChange={(e) => setCarbonPriceUsd(Number(e.target.value))}
                        className="w-full accent-emerald-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* MACC KPI Overview Cards */}
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <span className="text-xs font-semibold uppercase text-emerald-800">Tiềm năng giảm phát thải</span>
                      <p className="mt-1 text-xl font-bold text-emerald-900">
                        {maccSimulation.totalPotentialReductionTons.toLocaleString()} tCO₂e
                      </p>
                      <p className="text-xs text-emerald-700 mt-0.5">
                        Giảm {((maccSimulation.totalPotentialReductionTons / (maccSimulation.totalInventoryCo2eTons || 1)) * 100).toFixed(1)}% tổng điểm nóng
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">Tổng CAPEX đầu tư</span>
                      <p className="mt-1 text-xl font-bold text-foreground">
                        ${maccSimulation.totalCapexRequiredUsd.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">Đầu tư công nghệ khử carbon</p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">OPEX tiết kiệm/năm</span>
                      <p className="mt-1 text-xl font-bold text-emerald-600">
                        +${maccSimulation.netAnnualSavingsUsd.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">Tiết kiệm năng lượng & vận hành</p>
                    </div>

                    <div className="rounded-xl border border-border bg-card p-4">
                      <span className="text-xs font-semibold uppercase text-muted-foreground">Hoàn vốn trung bình</span>
                      <p className="mt-1 text-xl font-bold text-foreground">
                        {maccSimulation.netAnnualSavingsUsd > 0
                          ? (maccSimulation.totalCapexRequiredUsd / maccSimulation.netAnnualSavingsUsd).toFixed(1)
                          : "3.4"} năm
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">Hồi vốn nhanh nhờ tiết kiệm điện & nhiệt</p>
                    </div>
                  </div>

                  {/* Abatement Levers Details Table */}
                  <div className="rounded-xl border border-border bg-card p-5">
                    <h3 className="font-semibold text-foreground mb-3">Bảng xếp hạng 5 đòn bẩy khử carbon theo suất chi phí biên</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                            <th className="py-2.5 px-3">Giải pháp khử carbon</th>
                            <th className="py-2.5 px-3">Chi phí biên (MAC)</th>
                            <th className="py-2.5 px-3">Tiềm năng giảm</th>
                            <th className="py-2.5 px-3">CAPEX ước tính</th>
                            <th className="py-2.5 px-3">Tiết kiệm OPEX/năm</th>
                            <th className="py-2.5 px-3">Hoàn vốn</th>
                            <th className="py-2.5 px-3">Độ sẵn sàng</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {maccSimulation.interventions.map((lever) => (
                            <tr key={lever.id} className="hover:bg-muted/20">
                              <td className="py-3 px-3">
                                <div className="font-semibold text-foreground">{lever.title}</div>
                                <div className="text-[11px] text-muted-foreground mt-0.5">{lever.vietnamRegulatoryAlignment}</div>
                              </td>
                              <td className="py-3 px-3 font-semibold">
                                <span
                                  className={`inline-flex items-center rounded px-2 py-0.5 text-xs ${
                                    lever.abatementCostUsdPerTon < 0
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {lever.abatementCostUsdPerTon > 0 ? "+" : ""}
                                  {lever.abatementCostUsdPerTon} $/tCO₂e
                                </span>
                              </td>
                              <td className="py-3 px-3 font-medium text-foreground">
                                {lever.annualCo2eReductionTons.toLocaleString()} tCO₂e/năm
                              </td>
                              <td className="py-3 px-3 text-muted-foreground">${lever.capexUsd.toLocaleString()}</td>
                              <td className="py-3 px-3 font-medium text-emerald-600">+${lever.annualOpexSavingsUsd.toLocaleString()}</td>
                              <td className="py-3 px-3 font-medium text-foreground">{lever.paybackPeriodYears} năm</td>
                              <td className="py-3 px-3">
                                <Badge variant="outline" className="border-slate-300 text-[11px]">
                                  {lever.technologyMaturity}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 3: CARBON TAX STRESS TEST */}
              {hotspotActiveTab === "stress" && maccSimulation && (
                <section className="space-y-4">
                  <div className="rounded-xl border border-border bg-card p-5">
                    <h3 className="font-semibold text-foreground">Mô phỏng chi phí carbon theo mức giá (tham khảo)</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Nhân tổng phát thải của inventory với từng mức giá carbon giả định. Đây không phải nghĩa vụ thuế hay CBAM thực tế; hàng dệt may hiện chưa thuộc danh mục hàng hóa CBAM.
                    </p>

                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                            <th className="py-2.5 px-3">Kịch bản giá</th>
                            <th className="py-2.5 px-3">Mức giá</th>
                            <th className="py-2.5 px-3">Chi phí nếu giữ nguyên phát thải</th>
                            <th className="py-2.5 px-3">Sau mức giảm theo mẫu MACC (giả định)</th>
                            <th className="py-2.5 px-3">Chênh lệch/năm</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {stressScenarios.map((scen) => (
                            <tr key={scen.scenarioName} className="hover:bg-muted/20">
                              <td className="py-3 px-3 font-semibold text-foreground">{scen.scenarioName}</td>
                              <td className="py-3 px-3 font-medium text-slate-700">${scen.taxPerTonUsd} / tCO₂e</td>
                              <td className="py-3 px-3 text-destructive font-medium">
                                ${Math.round(scen.currentAnnualTaxExpenseUsd).toLocaleString()}
                              </td>
                              <td className="py-3 px-3 text-muted-foreground">
                                ${Math.round(scen.abatedAnnualTaxExpenseUsd).toLocaleString()}
                              </td>
                              <td className="py-3 px-3">
                                <span className="inline-flex items-center rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                                  +${Math.round(scen.annualTaxSavedUsd).toLocaleString()} / năm
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-4 rounded-lg border border-sky-200 bg-sky-50/60 p-3 text-xs text-sky-900 flex items-start gap-2">
                      <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Lưu ý:</strong> Mức giảm theo mẫu MACC là tỷ lệ giả định cho các giải pháp phổ biến, chưa dựa trên thiết bị thực tế của cơ sở. Cần đánh giá kỹ thuật trước khi dùng cho quyết định đầu tư.
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* TAB 4: BAT BENCHMARKS */}
              {hotspotActiveTab === "bat" && maccSimulation && (
                <section className="space-y-4">
                  <div className="rounded-xl border border-border bg-card p-5">
                    <h3 className="font-semibold text-foreground">Đối sánh Công nghệ Tốt nhất Hiện có (BAT Benchmarks)</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      So sánh suất tiêu hao năng lượng và phát thải thực tế của dây chuyền so với tiêu chuẩn kỹ thuật tốt nhất theo IFC / BREF Châu Âu.
                    </p>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {batBenchmarksList.map((bat) => (
                        <div key={bat.category} className="rounded-lg border border-border bg-muted/20 p-4">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm text-foreground">{bat.category}</span>
                            <Badge
                              variant="outline"
                              className={
                                bat.gapPercent > 20
                                  ? "border-rose-300 bg-rose-50 text-rose-700"
                                  : "border-amber-300 bg-amber-50 text-amber-700"
                              }
                            >
                              Khoảng cách BAT: +{bat.gapPercent}%
                            </Badge>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                            <div className="rounded bg-background p-2 border border-border/60">
                              <span className="text-muted-foreground">Hiện trạng thực tế:</span>
                              <div className="font-bold text-destructive mt-0.5">{bat.actualIntensity}</div>
                            </div>
                            <div className="rounded bg-background p-2 border border-border/60">
                              <span className="text-muted-foreground">Mục tiêu chuẩn BAT:</span>
                              <div className="font-bold text-emerald-600 mt-0.5">{bat.batIntensity}</div>
                            </div>
                          </div>

                          <div className="mt-2 text-[11px] text-muted-foreground">
                            <strong>Nguồn chuẩn hóa:</strong> {bat.batSource}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Audit Findings, Limitations and Tamper-Proof Cryptographic Hash */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-foreground">Điểm cần xử lý và giới hạn</h2>
              <span className="text-xs text-muted-foreground">
                {inventory.result.findings.length} ghi nhận rà soát
              </span>
            </div>
            <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
              {findingSummary.map((item) => (
                <li
                  key={item.key}
                  className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-muted/20 p-3 text-xs"
                >
                  <span className="shrink-0 mt-0.5">
                    {item.severity === "blocker" ? (
                      <AlertOctagon className="h-4 w-4 text-destructive" />
                    ) : item.severity === "warning" ? (
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    ) : (
                      <Info className="h-4 w-4 text-sky-500" />
                    )}
                  </span>
                  <div className="flex-1">
                    <span className="font-medium text-foreground">
                      {severityVi(item.severity)}:
                    </span>{" "}
                    <span>{item.text}</span>
                    {findingSummaryDetail(item) ? (
                      <p className="mt-1 text-[11px] text-muted-foreground">{findingSummaryDetail(item)}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground leading-relaxed border-t border-border/60 pt-3">
              {ghgDisclaimerVi(inventory.result.disclaimer)}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 p-2.5 font-mono text-xs text-muted-foreground">
              <span className="break-all">Result SHA-256: {inventory.resultSha256}</span>
              <button
                type="button"
                onClick={copyHash}
                className="inline-flex items-center gap-1 text-[11px] font-sans font-medium text-primary hover:underline"
              >
                {copiedHash ? "Đã sao chép" : "Sao chép mã"}
              </button>
            </div>
          </section>
        </>
      )}
    </WorkspaceFrame>
  );
}
