import {
  isMenuPathVisibleForProfile,
  type WorkspaceProfile,
} from "@/lib/workspace/workspaceProfile";

// Điều hướng dashboard tinh gọn (từ 27 mục / 6 nhóm → 4 nhóm rõ luồng theo Workspace Mode):
// Tổng quan → Danh mục & Dữ liệu · Chuỗi cung ứng · Phát thải & Tuân thủ · (Thí điểm nếu bật)
// → Cảnh báo / Báo cáo / Gói dịch vụ / Cài đặt.
export type NavigationEntry = {
  path: string;
  icon: string;
  labelKey?: string;
  label?: string;
  /** Các đường dẫn con/đã gộp cũng sẽ tô sáng mục menu này. */
  matchPaths?: readonly string[];
  /** Cờ đánh dấu mục chỉ hiện khi bật Pilot Flag tương ứng. */
  pilotOnly?: boolean;
};

export const ROOT_MENU_ITEMS: readonly NavigationEntry[] = [
  { icon: "BarChart3", labelKey: "overview", path: "/overview" },
];

export const SIDEBAR_GROUPS = [
  {
    id: "catalog",
    label: "Danh mục & Dữ liệu",
    icon: "Layers3",
    items: [
      {
        path: "/products",
        labelKey: "product",
        icon: "Package",
        matchPaths: ["/assessment", "/summary", "/carbon-calculator", "/calculation-history", "/passport-dashboard"],
      },
      {
        path: "/facilities",
        label: "Cơ sở & Quy trình",
        icon: "Factory",
        matchPaths: ["/processes", "/carbon-operations"],
      },
      {
        path: "/activity-data",
        label: "Dữ liệu hoạt động",
        icon: "Activity",
        matchPaths: ["/data-quality", "/data-gap"],
      },
      {
        path: "/evidence",
        labelKey: "evidence",
        icon: "FileText",
      },
    ],
  },
  {
    id: "supply-chain",
    label: "Chuỗi cung ứng",
    icon: "Truck",
    items: [
      { path: "/suppliers", label: "Nhà cung ứng", icon: "Users" },
      {
        path: "/logistics",
        labelKey: "logistics",
        icon: "Truck",
        matchPaths: ["/transport", "/track-shipment"],
      },
    ],
  },
  {
    id: "analytics-compliance",
    label: "Phát thải & Tuân thủ",
    icon: "ShieldCheck",
    items: [
      {
        path: "/emissions",
        label: "Phát thải & Điểm nóng",
        icon: "Flame",
        matchPaths: ["/hotspots"],
      },
      {
        path: "/mitigation-operations",
        label: "Giảm phát thải",
        icon: "Scale",
      },
      {
        path: "/vietnam-carbon",
        label: "Carbon Việt Nam",
        icon: "ClipboardCheck",
        matchPaths: ["/vn-mrv"],
      },
      {
        path: "/export",
        labelKey: "export",
        icon: "FileCheck",
        matchPaths: ["/compliance"],
      },
      {
        path: "/verification",
        label: "Kiểm toán & Xác minh",
        icon: "ShieldCheck",
        matchPaths: ["/evidence-graph", "/audit-trail", "/audit"],
      },
    ],
  },
  {
    id: "pilot",
    label: "Thí điểm (Pilot)",
    icon: "Sparkles",
    items: [
      { path: "/industry-packs", label: "Industry Packs", icon: "Layers3", pilotOnly: true },
      { path: "/climate-risk", label: "Rủi ro khí hậu", icon: "CloudSun", pilotOnly: true },
      { path: "/connected-data", label: "WeaveNode IoT", icon: "RadioTower", matchPaths: ["/weavenode"], pilotOnly: true },
    ],
  },
] as const;

export const TAIL_MENU_ITEMS: readonly NavigationEntry[] = [
  { icon: "Inbox", label: "Cảnh báo", path: "/inbox" },
  {
    icon: "TrendingUp",
    labelKey: "reports",
    path: "/report-builder",
    matchPaths: ["/reports", "/cbam-report"],
  },
  { icon: "CreditCard", labelKey: "billing", path: "/billing" },
];

/** Tất cả đường dẫn khai báo trên cấu trúc menu (mỗi đường dẫn xuất hiện đúng một lần). */
export const ALL_MENU_PATHS: string[] = [
  ...ROOT_MENU_ITEMS.map((item) => item.path),
  ...SIDEBAR_GROUPS.flatMap((group) => group.items.map((item) => item.path as string)),
  ...TAIL_MENU_ITEMS.map((item) => item.path),
  "/settings",
];

export function isNavigationActive(pathname: string, target: string) {
  return pathname === target || pathname.startsWith(`${target}/`);
}

export function isNavigationEntryActive(
  pathname: string,
  entry: Pick<NavigationEntry, "path" | "matchPaths">,
  toAppPath: (path: string) => string = (path) => path
): boolean {
  if (isNavigationActive(pathname, toAppPath(entry.path))) return true;
  if (!entry.matchPaths?.length) return false;
  return entry.matchPaths.some((alias) => isNavigationActive(pathname, toAppPath(alias)));
}

export function canShowNavigation(
  path: string,
  access: { isDemo: boolean; isTrial: boolean; canAccessSettings: boolean },
  profile?: WorkspaceProfile
) {
  if (profile && !isMenuPathVisibleForProfile(path, profile)) {
    return false;
  }
  if (access.isDemo) return true;
  if (path === "/settings") return access.canAccessSettings;
  if (
    access.isTrial &&
    (path === "/export" || path === "/reports" || path === "/report-builder")
  ) {
    return false;
  }
  return true;
}
