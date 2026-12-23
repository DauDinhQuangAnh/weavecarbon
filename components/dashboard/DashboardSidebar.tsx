"use client";

import React, { useEffect, useState } from "react";
import AutoLocalizer from "@/components/i18n/AutoLocalizer";
import AppLanguageToggle from "@/components/i18n/AppLanguageToggle";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  BarChart3,
  Calculator as CalculatorIcon,
  CreditCard,
  Factory,
  DatabaseZap,
  Sparkles,
  ClipboardCheck,
  CloudSun,
  Scale,
  Layers3,
  FileCheck,
  FileText,
  History,
  Leaf,
  Loader2,
  LogOut,
  Package,
  Settings,
  TrendingUp,
  Truck,
  Users,
  RadioTower,
  Activity,
  GitBranch,
  Inbox,
  Workflow,
  Flame,
  ShieldCheck,
  ChevronDown,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import CommandPalette from "@/components/dashboard/CommandPalette";
import { proactiveAlertsApi } from "@/lib/aiReportsApi";
import { useTranslations } from "next-intl";
import { useAuth } from "@/contexts/AuthContext";
import { authTokenStore } from "@/lib/apiClient";
import { useAppRoutes } from "@/lib/demo/routes";
import { usePermissions } from "@/hooks/usePermissions";
import { useWorkspaceProfile } from "@/hooks/useWorkspaceProfile";
import { Button } from "@/components/ui/button";
import { getSubscriptionPlanFamily } from "@/lib/subscriptionPlans";
import { Company, Profile } from "@/types/app.type";
import {
  ROOT_MENU_ITEMS,
  SIDEBAR_GROUPS,
  TAIL_MENU_ITEMS,
  canShowNavigation,
  isNavigationEntryActive,
  type NavigationEntry,
} from "@/lib/dashboard/navigation";
import { WORKSPACE_MODE_META, type WorkspaceMode } from "@/lib/workspace/workspaceProfile";

interface DashboardSidebarProps {
  company: Company | null;
  companyLoading?: boolean;
  companyConfirmedMissing?: boolean;
  profile: Profile | null;
  currentPlan: string | null;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

const icons = {
  AlertCircle,
  BarChart3,
  CalculatorIcon,
  CreditCard,
  Factory,
  DatabaseZap,
  ClipboardCheck,
  CloudSun,
  Scale,
  Layers3,
  FileCheck,
  FileText,
  History,
  Package,
  Settings,
  TrendingUp,
  Truck,
  Users,
  RadioTower,
  Activity,
  GitBranch,
  Inbox,
  Workflow,
  Flame,
  ShieldCheck,
  Sparkles,
};
type NavigationItem = NavigationEntry & { icon: keyof typeof icons };

function NavPendingSpinner() {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" aria-hidden /> : null;
}

const DEFAULT_EXPANDED_GROUPS = ["catalog", "supply-chain", "analytics-compliance"];

const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  company,
  companyLoading = false,
  companyConfirmedMissing = false,
  profile,
  currentPlan,
  sidebarOpen,
  onToggleSidebar,
}) => {
  const t = useTranslations("sidebar");
  const { user, signOut, isDemoSession, exitDemoSession } = useAuth();
  const { canAccessSettings, isTrialPlan: isTrialPlanFromPermissions } =
    usePermissions();
  const appRoutes = useAppRoutes();
  const router = useRouter();
  const pathname = usePathname();
  const { profile: workspaceProfile, updateProfile: updateWorkspaceProfile } =
    useWorkspaceProfile(company, isDemoSession);

  const [pendingPath, setPendingPath] = useState<string | null>(null);
  useEffect(() => {
    setPendingPath(null);
  }, [pathname]);
  useEffect(() => {
    if (!pendingPath) return;
    const timer = window.setTimeout(() => setPendingPath(null), 10_000);
    return () => window.clearTimeout(timer);
  }, [pendingPath]);

  const [expandedGroups, setExpandedGroups] = useState<string[]>(DEFAULT_EXPANDED_GROUPS);
  useEffect(() => {
    const group = SIDEBAR_GROUPS.find((entry) =>
      entry.items.some((item) =>
        isNavigationEntryActive(pathname || "", item as NavigationItem, appRoutes.toAppPath)
      )
    );
    if (group) {
      setExpandedGroups((previous) =>
        previous.includes(group.id) ? previous : [...previous, group.id]
      );
    }
  }, [pathname, appRoutes]);

  const [isLeavingDemo, setIsLeavingDemo] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [unreadAlerts, setUnreadAlerts] = useState(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!company?.id || isDemoSession) return;
    let alive = true;
    proactiveAlertsApi
      .list(true)
      .then((d) => alive && setUnreadAlerts(d.unreadCount))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [company?.id, isDemoSession]);

  const hasSession = Boolean(
    user?.id || profile?.id || authTokenStore.getAccessToken()
  );
  const homeHref = hasSession ? appRoutes.homePath : "/";

  const handleSidebarNavigate = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("sidebarNavigate"));
      if (window.innerWidth < 1024) {
        onToggleSidebar();
      }
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  const handleExitDemo = async () => {
    if (isLeavingDemo) return;
    setIsLeavingDemo(true);
    try {
      await exitDemoSession();
      router.push("/");
    } finally {
      setIsLeavingDemo(false);
    }
  };

  const isActive = (item: NavigationItem) => {
    if (pendingPath) return pendingPath === item.path;
    return isNavigationEntryActive(pathname || "", item, appRoutes.toAppPath);
  };

  const menuPlan = currentPlan || company?.current_plan || null;
  const isTrialPlan =
    isTrialPlanFromPermissions ||
    getSubscriptionPlanFamily(menuPlan) === "trial";

  const access = { isDemo: isDemoSession, isTrial: isTrialPlan, canAccessSettings };
  const visibleRootItems = ROOT_MENU_ITEMS.filter((item) =>
    canShowNavigation(item.path, access, workspaceProfile)
  ) as NavigationItem[];
  const visibleTailItems = TAIL_MENU_ITEMS.filter((item) =>
    canShowNavigation(item.path, access, workspaceProfile)
  ) as NavigationItem[];

  const renderMenuItem = (item: NavigationItem, nested = false) => {
    const active = isActive(item);
    const Icon = icons[item.icon];
    const href = appRoutes.toAppPath(item.path);
    const prefetchOnIntent = () => router.prefetch(href);
    const labelText = item.labelKey ? t(item.labelKey) : item.label;
    return (
      <Link
        key={item.path}
        href={href}
        prefetch={false}
        title={sidebarOpen ? undefined : labelText}
        aria-current={active ? "page" : undefined}
        onMouseEnter={prefetchOnIntent}
        onFocus={prefetchOnIntent}
        onTouchStart={prefetchOnIntent}
        onClick={(event) => {
          if (active) {
            event.preventDefault();
            return;
          }
          if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) {
            setPendingPath(item.path);
          }
          handleSidebarNavigate();
        }}
        className={`group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
          nested && sidebarOpen ? "pl-8" : ""
        } ${
          active
            ? "bg-secondary font-medium text-secondary-foreground shadow-[0_1px_0_hsl(0_0%_100%/0.8)_inset]"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
      >
        <Icon
          className={`h-4 w-4 shrink-0 transition-colors ${
            active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
          }`}
        />
        {sidebarOpen && <span className="flex-1 truncate">{labelText}</span>}
        {sidebarOpen && item.path === "/inbox" && unreadAlerts > 0 && (
          <span className="rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {unreadAlerts > 9 ? "9+" : unreadAlerts}
          </span>
        )}
        <NavPendingSpinner />
      </Link>
    );
  };

  return (
    <>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/20 backdrop-blur-sm lg:hidden"
          onClick={onToggleSidebar}
        />
      )}

      <aside
        aria-hidden={!sidebarOpen ? true : undefined}
        className={`fixed inset-y-0 left-0 z-50 flex min-h-0 w-64 shrink-0 flex-col overflow-hidden border-r border-border bg-sidebar-background/85 backdrop-blur-xl transition-transform duration-200 ease-out will-change-transform motion-reduce:transition-none lg:z-20 lg:h-dvh lg:translate-x-0 lg:visible ${
          sidebarOpen ? "translate-x-0 visible" : "-translate-x-full invisible"
        }`}
      >
        <AutoLocalizer />
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] lg:p-4">
          <Link prefetch={false} href={homeHref} className="flex min-w-0 items-center gap-2" title="WeaveCarbon">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy">
              <Leaf className="h-4 w-4 text-accent" />
            </span>
            {sidebarOpen && (
              <span className="min-w-0">
                <span className="block font-display text-sm font-semibold leading-tight text-foreground">
                  Weave<span className="text-primary">Carbon</span>
                </span>
                <span className="block truncate text-[10px] leading-tight text-muted-foreground">
                  {WORKSPACE_MODE_META[workspaceProfile.mode].shortLabel}
                </span>
              </span>
            )}
          </Link>
          {sidebarOpen && <AppLanguageToggle compact />}
        </div>

        {sidebarOpen && (
          <div className="space-y-2 px-3 pt-2.5">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex w-full items-center justify-between rounded-lg border border-border bg-background/80 px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              <span className="inline-flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5" /> Tìm nhanh…
              </span>
              <kbd className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px]">Ctrl+K</kbd>
            </button>

            {isDemoSession ? (
              <div className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-muted/30 px-2 py-1">
                <SlidersHorizontal className="h-3 w-3 shrink-0 text-primary" />
                <select
                  aria-label="Chế độ không gian làm việc"
                  value={workspaceProfile.mode}
                  onChange={(e) =>
                    updateWorkspaceProfile((cur) => ({
                      ...cur,
                      mode: e.target.value as WorkspaceMode,
                    }))
                  }
                  className="h-6 w-full bg-transparent text-[11px] font-medium text-foreground focus:outline-none"
                >
                  <option value="hybrid">Chế độ: Kết hợp (A + B)</option>
                  <option value="product_export">Chế độ: Sản phẩm &amp; Xuất khẩu</option>
                  <option value="industrial_mrv">Chế độ: Nhà máy &amp; VN MRV</option>
                </select>
              </div>
            ) : null}
          </div>
        )}

        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-3">
          {visibleRootItems.map((item) => renderMenuItem(item))}
          {SIDEBAR_GROUPS.map((group) => {
            const visibleItems = (group.items as readonly NavigationItem[]).filter((item) =>
              canShowNavigation(item.path, access, workspaceProfile)
            );
            if (visibleItems.length === 0) return null;
            const open = expandedGroups.includes(group.id);
            const Icon = icons[group.icon];
            const groupActive = visibleItems.some((item) => isActive(item));
            return (
              <div key={group.id} className="w-full">
                {sidebarOpen && (
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`navigation-${group.id}`}
                    className={`mt-2 flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wide transition-colors ${
                      groupActive
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                    onClick={() =>
                      setExpandedGroups((previous) =>
                        open ? previous.filter((id) => id !== group.id) : [...previous, group.id]
                      )
                    }
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="flex-1">{group.label}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                )}
                {(!sidebarOpen || open) && (
                  <div id={`navigation-${group.id}`} className="animate-fade-in space-y-0.5">
                    {visibleItems.map((item) => renderMenuItem(item, true))}
                  </div>
                )}
              </div>
            );
          })}
          <div className="mt-2 w-full space-y-0.5 border-t border-border pt-2">
            {visibleTailItems.map((item) => renderMenuItem(item))}
            {canShowNavigation("/settings", access, workspaceProfile) &&
              renderMenuItem({ path: "/settings", icon: "Settings", labelKey: "settings" })}
          </div>
        </nav>

        <div className="border-t border-border px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:p-3">
          {sidebarOpen && (
            <div className="mb-2 px-1">
              <p className="truncate text-sm font-medium text-foreground" data-no-auto-i18n>
                {profile?.full_name || user?.email}
              </p>
              <p className="truncate text-xs text-muted-foreground" data-no-auto-i18n>
                {company?.name || (companyLoading ? "" : companyConfirmedMissing ? "No company" : "")}
              </p>
            </div>
          )}

          {isDemoSession ? (
            <div className={sidebarOpen ? "space-y-2.5" : "flex justify-center"}>
              {sidebarOpen && (
                <div className="rounded-xl border border-warning/30 bg-warning/10 p-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-warning">
                    Demo mode
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-foreground">
                    Thoát khỏi chế độ demo
                  </p>
                </div>
              )}
              <Button
                variant="outline"
                size="sm"
                title="Thoát demo"
                disabled={isLeavingDemo}
                className={
                  sidebarOpen
                    ? "h-9 w-full justify-center gap-2 disabled:opacity-100"
                    : "h-9 w-9 rounded-full p-0"
                }
                onClick={() => {
                  void handleExitDemo();
                }}
              >
                {isLeavingDemo ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4 shrink-0" />
                )}
                {sidebarOpen && (
                  <span className="truncate">
                    {isLeavingDemo ? "Đang thoát demo..." : "Thoát demo"}
                  </span>
                )}
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className={
                sidebarOpen
                  ? "h-9 w-full justify-center gap-2"
                  : "h-9 w-9 p-0"
              }
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {sidebarOpen && <span className="truncate">{t("signOut")}</span>}
            </Button>
          )}
        </div>
      </aside>
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        workspaceProfile={workspaceProfile}
      />
    </>
  );
};

export default DashboardSidebar;
