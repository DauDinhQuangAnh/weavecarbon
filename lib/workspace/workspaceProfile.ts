export type WorkspaceMode = "product_export" | "industrial_mrv" | "hybrid";

export type WorkspaceIndustry =
  | "textile_apparel"
  | "agriculture"
  | "steel"
  | "cement"
  | "aluminium"
  | "construction_materials"
  | "fertiliser_chemicals"
  | "mining_minerals"
  | "general";

export interface WorkspacePilotFlags {
  /** WeaveNode IoT gateway, telemetry & sub-meter reconciliation (G2-06/G2-10). */
  weavenode: boolean;
  /** Physical climate risk GIS / ERA5 / CMIP6 screening (G2-07). */
  climateRisk: boolean;
  /** 7-sector Industry Packs pilot workspace (G2-05/G2-12). */
  industryPacks: boolean;
  /** Extended customs & trade compliance dossiers R01–R11 / R17 / R18 inside /export. */
  extendedExportDocs: boolean;
  /** VN ETS / Allowance & Quota tab inside /mitigation-operations (G2-04). */
  quotaAllowances: boolean;
}

export interface WorkspaceProfile {
  mode: WorkspaceMode;
  industry: WorkspaceIndustry;
  pilots: WorkspacePilotFlags;
  configured?: boolean;
}

export interface WorkspaceCompanySeed {
  id?: string | null;
  business_type?: string | null;
  domestic_market?: string | null;
  target_markets?: string[] | null;
}

export const WORKSPACE_PROFILE_EVENT = "weavecarbon:workspace-profile-changed";
const STORAGE_PREFIX = "weavecarbon_workspace_profile:";

export const DEFAULT_PILOT_FLAGS: WorkspacePilotFlags = {
  weavenode: false,
  climateRisk: false,
  industryPacks: false,
  extendedExportDocs: false,
  quotaAllowances: false,
};

export const WORKSPACE_MODE_META: Record<
  WorkspaceMode,
  {
    id: WorkspaceMode;
    title: string;
    shortLabel: string;
    description: string;
    audience: string;
    defaultGoal: "pcf_buyer" | "mau06" | "export_dossier";
  }
> = {
  product_export: {
    id: "product_export",
    title: "Sản phẩm & Xuất khẩu",
    shortLabel: "Sản phẩm · Xuất khẩu",
    description:
      "Tính dấu chân carbon sản phẩm (PCF), thu thập dữ liệu Scope 3 từ nhà cung cấp, quản lý logistics và hồ sơ xuất khẩu cho buyer.",
    audience: "Thương hiệu, doanh nghiệp gia công & xuất khẩu theo SKU",
    defaultGoal: "pcf_buyer",
  },
  industrial_mrv: {
    id: "industrial_mrv",
    title: "Nhà máy & Kiểm kê KNK",
    shortLabel: "Nhà máy · VN MRV",
    description:
      "Quản lý cơ sở/quy trình, thu thập hóa đơn điện/nhiên liệu, kiểm kê Scope 1–2–3, mô phỏng giảm phát thải và chuẩn bị Mẫu 06 (VN MRV).",
    audience: "Nhà máy sản xuất, cơ sở thuộc diện kiểm kê NĐ 06 / CBAM",
    defaultGoal: "mau06",
  },
  hybrid: {
    id: "hybrid",
    title: "Kết hợp cả 2 (Nhà máy + Xuất khẩu)",
    shortLabel: "Kết hợp (Nhà máy + Xuất khẩu)",
    description:
      "Nhập dữ liệu hoạt động và chứng từ 1 lần duy nhất, dùng chung cho cả kiểm kê KNK nhà máy (VN MRV) lẫn PCF & hồ sơ xuất khẩu.",
    audience: "Nhà máy sản xuất tại Việt Nam trực tiếp xuất khẩu quốc tế",
    defaultGoal: "export_dossier",
  },
};

export const WORKSPACE_INDUSTRY_OPTIONS: ReadonlyArray<{
  value: WorkspaceIndustry;
  label: string;
  cbamCovered: boolean;
}> = [
  { value: "general", label: "Sản xuất & Thương mại tổng hợp", cbamCovered: false },
  { value: "textile_apparel", label: "Dệt may & Da giày", cbamCovered: false },
  { value: "agriculture", label: "Nông nghiệp & Nông sản chế biến", cbamCovered: false },
  { value: "steel", label: "Thép & Hợp kim sắt (EU CBAM)", cbamCovered: true },
  { value: "cement", label: "Xi măng & Clinker (EU CBAM)", cbamCovered: true },
  { value: "aluminium", label: "Nhôm & Đúc kim loại (EU CBAM)", cbamCovered: true },
  { value: "fertiliser_chemicals", label: "Phân bón & Hóa chất (EU CBAM)", cbamCovered: true },
  { value: "construction_materials", label: "Vật liệu xây dựng & Gốm sứ", cbamCovered: false },
  { value: "mining_minerals", label: "Khai khoáng & Khoáng sản", cbamCovered: false },
];

export const WORKSPACE_PILOT_META: ReadonlyArray<{
  key: keyof WorkspacePilotFlags;
  title: string;
  description: string;
  routeHint?: string;
  badge: string;
}> = [
  {
    key: "extendedExportDocs",
    title: "Bộ chứng từ XNK & Hải quan mở rộng (R01–R11, R17, R18)",
    description:
      "Hiển thị thêm hồ sơ Commercial Invoice, Packing List, VNACCS, EUCDM, ICS2, EVFTA, GPSR, REACH SVHC và EPR trong trang Xuất khẩu.",
    routeHint: "/export",
    badge: "Thí điểm XNK",
  },
  {
    key: "quotaAllowances",
    title: "Quản trị Hạn ngạch & Tín chỉ carbon (VN ETS)",
    description:
      "Mở tab phân bổ hạn ngạch và vị thế thừa/thiếu trong trang Giảm phát thải (dành cho cơ sở thuộc diện phân bổ hạn ngạch).",
    routeHint: "/mitigation-operations",
    badge: "Thí điểm ETS",
  },
  {
    key: "industryPacks",
    title: "Industry Packs chuyên ngành (7 ngành công nghiệp)",
    description:
      "Mở không gian tính thí điểm theo taxonomy chuyên ngành (Thép, Xi măng, Nhôm, Hóa chất, VLXD, Khai khoáng, Dệt may).",
    routeHint: "/industry-packs",
    badge: "Thí điểm ngành",
  },
  {
    key: "weavenode",
    title: "WeaveNode IoT & Đối soát đồng hồ đo",
    description:
      "Mở phân hệ kết nối thiết bị đo có ký số Ed25519, phân cấp sub-meter và cập nhật firmware (chỉ bật khi có phần cứng thí điểm).",
    routeHint: "/connected-data",
    badge: "Thí điểm phần cứng",
  },
  {
    key: "climateRisk",
    title: "Rủi ro khí hậu vật lý (GIS / TCFD)",
    description:
      "Mở sổ cái tọa độ cơ sở và đánh giá hiểm họa khí hậu ERA5/CMIP6 cho dự án tư vấn TCFD / IFRS S2.",
    routeHint: "/climate-risk",
    badge: "Thí điểm TCFD",
  },
];

const VALID_MODES = new Set<WorkspaceMode>(["product_export", "industrial_mrv", "hybrid"]);
const VALID_INDUSTRIES = new Set<WorkspaceIndustry>(
  WORKSPACE_INDUSTRY_OPTIONS.map((item) => item.value)
);

export function normalizeWorkspaceMode(
  value: unknown,
  fallback: WorkspaceMode = "hybrid"
): WorkspaceMode {
  return typeof value === "string" && VALID_MODES.has(value as WorkspaceMode)
    ? (value as WorkspaceMode)
    : fallback;
}

export function normalizeWorkspaceIndustry(
  value: unknown,
  fallback: WorkspaceIndustry = "general"
): WorkspaceIndustry {
  return typeof value === "string" && VALID_INDUSTRIES.has(value as WorkspaceIndustry)
    ? (value as WorkspaceIndustry)
    : fallback;
}

export function normalizePilotFlags(raw: unknown): WorkspacePilotFlags {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_PILOT_FLAGS };
  const record = raw as Record<string, unknown>;
  return {
    weavenode: Boolean(record.weavenode),
    climateRisk: Boolean(record.climateRisk),
    industryPacks: Boolean(record.industryPacks),
    extendedExportDocs: Boolean(record.extendedExportDocs),
    quotaAllowances: Boolean(record.quotaAllowances),
  };
}

export function suggestWorkspaceModeForBusinessType(
  businessType?: string | null,
  targetMarkets?: string[] | null
): WorkspaceMode {
  const normalizedType = String(businessType || "").trim().toLowerCase();
  if (normalizedType === "shop_online" || normalizedType === "brand") {
    return "product_export";
  }
  if (normalizedType === "factory") {
    const exportMarkets = (targetMarkets || [])
      .map((code) => String(code || "").trim().toUpperCase())
      .filter((code) => code && code !== "VN");
    return exportMarkets.length > 0 ? "hybrid" : "industrial_mrv";
  }
  return "hybrid";
}

export function deriveDefaultWorkspaceProfile(
  company?: WorkspaceCompanySeed | null,
  isDemo = false
): WorkspaceProfile {
  if (isDemo) {
    return {
      mode: "hybrid",
      industry: "general",
      pilots: { ...DEFAULT_PILOT_FLAGS },
      configured: false,
    };
  }
  return {
    mode: suggestWorkspaceModeForBusinessType(company?.business_type, company?.target_markets),
    industry: "general",
    pilots: { ...DEFAULT_PILOT_FLAGS },
    configured: false,
  };
}

export function normalizeWorkspaceProfile(
  raw: unknown,
  fallback: WorkspaceProfile
): WorkspaceProfile {
  if (!raw || typeof raw !== "object") return fallback;
  const record = raw as Record<string, unknown>;
  return {
    mode: normalizeWorkspaceMode(record.mode, fallback.mode),
    industry: normalizeWorkspaceIndustry(record.industry, fallback.industry),
    pilots: normalizePilotFlags(record.pilots),
    configured: typeof record.configured === "boolean" ? record.configured : true,
  };
}

function storageKey(companyId?: string | null, isDemo = false): string {
  if (isDemo) return `${STORAGE_PREFIX}demo`;
  const id = String(companyId || "").trim();
  return `${STORAGE_PREFIX}${id || "default"}`;
}

export function readWorkspaceProfile(
  company?: WorkspaceCompanySeed | null,
  isDemo = false
): WorkspaceProfile {
  const fallback = deriveDefaultWorkspaceProfile(company, isDemo);
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey(company?.id, isDemo));
    if (!raw) return fallback;
    return normalizeWorkspaceProfile(JSON.parse(raw), fallback);
  } catch {
    return fallback;
  }
}

export function writeWorkspaceProfile(
  profile: WorkspaceProfile,
  companyId?: string | null,
  isDemo = false
): WorkspaceProfile {
  const normalized: WorkspaceProfile = {
    mode: normalizeWorkspaceMode(profile.mode),
    industry: normalizeWorkspaceIndustry(profile.industry),
    pilots: normalizePilotFlags(profile.pilots),
    configured: true,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(storageKey(companyId, isDemo), JSON.stringify(normalized));
      window.dispatchEvent(
        new CustomEvent(WORKSPACE_PROFILE_EVENT, {
          detail: { companyId: companyId || null, isDemo, profile: normalized },
        })
      );
    } catch {
      // Ignore storage quota or private-mode errors.
    }
  }
  return normalized;
}

/**
 * Determine whether a primary navigation route should be shown for the active WorkspaceProfile.
 * Direct URL access to merged or pilot routes still works for deep links and backwards compatibility.
 */
export function isMenuPathVisibleForProfile(path: string, profile: WorkspaceProfile): boolean {
  const { mode, pilots } = profile;

  // Pilot-only routes (hidden by default unless opted in)
  if (path === "/connected-data") return pilots.weavenode;
  if (path === "/climate-risk") return pilots.climateRisk;
  if (path === "/industry-packs") return pilots.industryPacks;

  // Always available core routes across all modes
  if (
    path === "/overview" ||
    path === "/evidence" ||
    path === "/suppliers" ||
    path === "/verification" ||
    path === "/inbox" ||
    path === "/report-builder" ||
    path === "/reports" ||
    path === "/billing" ||
    path === "/settings"
  ) {
    return true;
  }

  // Mode A: Product & Export
  if (mode === "product_export") {
    return path === "/products" || path === "/logistics" || path === "/export" || path === "/activity-data";
  }

  // Mode B: Industrial Factory & VN MRV
  if (mode === "industrial_mrv") {
    return (
      path === "/facilities" ||
      path === "/activity-data" ||
      path === "/emissions" ||
      path === "/mitigation-operations" ||
      path === "/vietnam-carbon"
    );
  }

  // Mode AB: Hybrid (both tracks enabled, still excluding disabled pilots)
  return (
    path === "/products" ||
    path === "/facilities" ||
    path === "/activity-data" ||
    path === "/logistics" ||
    path === "/emissions" ||
    path === "/mitigation-operations" ||
    path === "/vietnam-carbon" ||
    path === "/export"
  );
}

/**
 * Filter AI Report definitions (BC-01..BC-15) to match the active WorkspaceMode and Pilot Flags.
 */
export function isAiReportRecommendedForProfile(
  code: string,
  profile: WorkspaceProfile
): boolean {
  const { mode, pilots } = profile;

  // Pilot-gated reports
  if (code === "BC-06") return pilots.quotaAllowances;
  if (code === "BC-12") return pilots.climateRisk;
  if (code === "BC-15") return pilots.weavenode;

  // Shared core reports
  if (code === "BC-01" || code === "BC-09" || code === "BC-10" || code === "BC-11") {
    return true;
  }

  if (mode === "product_export") {
    return code === "BC-04" || code === "BC-05" || code === "BC-13" || code === "BC-14";
  }

  if (mode === "industrial_mrv") {
    return code === "BC-02" || code === "BC-03" || code === "BC-07" || code === "BC-08";
  }

  // Hybrid: all non-pilot reports
  return true;
}
