"use client";

import React, { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { api, authTokenStore } from "@/lib/apiClient";
import { getSubscriptionApiPayload } from "@/lib/subscriptionApi";
import { ACCOUNT_ENDPOINT_ENABLED } from "@/lib/env";
import {
  TARGET_MARKET_OPTIONS,
  formatTargetMarketLabel,
  normalizeDomesticMarketCode,
  normalizeTargetMarkets } from
"@/lib/targetMarkets";
import {
  resolveSubscriptionState,
  type SubscriptionApiPayload } from
"@/lib/subscriptionState";
import { PRODUCT_USAGE_UPDATED_EVENT } from "@/lib/productUsageEvents";
import {
  getStandardSkuLimitFromPlan,
  getSubscriptionPlanFamily,
  normalizeSubscriptionPlan } from
"@/lib/subscriptionPlans";
import { writeSubscriptionLockState } from "@/lib/subscriptionLockState";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription } from
"@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue } from
"@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle } from
"@/components/ui/dialog";
import { Building2, Clock, Save, X, Zap, User, KeyRound } from "lucide-react";
import { PRICING_PLANS } from '@/lib/pricing/plans';
import WorkspaceProfileCard from "./WorkspaceProfileCard";
import { toast } from "sonner";interface CompanyData {
  id: string;
  name: string;
  business_type: "shop_online" | "brand" | "factory";
  domestic_market?: string | null;
  target_markets: string[] | null;
  current_plan: string;
  address?: string | null;
  tax_id?: string | null;
  phone?: string | null;
  created_at?: string;
}

interface AccountData {
  profile?: {
    created_at?: string;
  } | null;
  company?: CompanyData | null;
}

interface UsageLimits {
  productsUsed: number;
  productsLimit: number;
  membersUsed: number;
  membersLimit: number;
  apiCallsUsed: number;
  apiCallsLimit: number;
}

interface SubscriptionData extends SubscriptionApiPayload {
  limits?: {
    products?: number;
    members?: number;
    api_calls_per_month?: number;
  };
  usage?: {
    products?: number;
    products_count?: number;
    products_limit?: number;
    members?: number;
    members_count?: number;
    members_limit?: number;
    api_calls_this_month?: number;
    api_calls_used?: number;
    api_calls_limit?: number;
  };
}

interface PaymentSessionData {
  payment_url?: string;
  vnpay_url?: string;
  checkout_url?: string;
  session_id?: string;
}

// Official price list (lib/pricing/plans.ts): Starter is one 20-SKU package.
const SKU_TIERS: { value: 20 | 35 | 50; label: string; price: string }[] = [
  { value: 20, label: `${PRICING_PLANS.starter.name} (+20 SKU)`, price: PRICING_PLANS.starter.priceLabel.vi },
];

const TRIAL_PRODUCTS_LIMIT = 5;
const TRIAL_MEMBERS_LIMIT = 1;

const SystemSettings: React.FC = () => {
  const t = useTranslations("settings.system");
  const tPricing = useTranslations("pricingModal");
  const router = useRouter();
  const displayLocale = "vi-VN";
  const { user, updateUser, refreshUser, isDemoSession } = useAuth();
  const { canAccessSystemSettings } = usePermissions();
  const [company, setCompany] = useState<CompanyData | null>(null);
  const [accountCreatedAt, setAccountCreatedAt] = useState<string | null>(null);
  const [usageLimits, setUsageLimits] = useState<UsageLimits | null>(null);
  const [subscriptionInfo, setSubscriptionInfo] = useState<{
    plan: string;
    trialStartedAt: string | null;
    trialEndsAt: string | null;
    trialExpired: boolean;
    trialDaysRemaining: number | null;
    standardStartedAt: string | null;
    standardExpiresAt: string | null;
    standardExpired: boolean;
    standardDaysRemaining: number | null;
  }>({
    plan: "free",
    trialStartedAt: null,
    trialEndsAt: null,
    trialExpired: false,
    trialDaysRemaining: null,
    standardStartedAt: null,
    standardExpiresAt: null,
    standardExpired: false,
    standardDaysRemaining: null
  });
  const [showStandardModal, setShowStandardModal] = useState(false);
  const [selectedSku, setSelectedSku] = useState<20 | 35 | 50>(20);
  const [purchasing, setPurchasing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [personalEditMode, setPersonalEditMode] = useState(false);
  const [personalSaving, setPersonalSaving] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const createdDateSource = accountCreatedAt || subscriptionInfo.trialStartedAt;
  const createdDateLabel = createdDateSource ?
  new Date(createdDateSource).toLocaleDateString(displayLocale) :
  t("notUpdated");

  const [personalForm, setPersonalForm] = useState({
    full_name: "",
    email: ""
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: ""
  });

  const [formData, setFormData] = useState({
    name: "",
    business_type: "brand" as "shop_online" | "brand" | "factory",
    domestic_market: "VN",
    target_markets: [] as string[],
    address: "",
    tax_id: "",
    phone: ""
  });

  const businessTypeLabel =
  company?.business_type === "brand" ?
  t("businessTypeBrand") :
  company?.business_type === "factory" ?
  t("businessTypeFactory") :
  company?.business_type === "shop_online" ?
  t("businessTypeShop") :
  t("notUpdated");

  const selectedTargetMarkets = normalizeTargetMarkets(formData.target_markets);
  const selectedDomesticMarket = normalizeDomesticMarketCode(
    formData.domestic_market,
    formData.target_markets
  );

  const resetCompanyForm = () => {
    setFormData({
      name: company?.name || "",
      business_type: company?.business_type || "brand",
      domestic_market: normalizeDomesticMarketCode(
        company?.domestic_market,
        company?.target_markets || []
      ),
      target_markets: normalizeTargetMarkets(company?.target_markets || []),
      address: company?.address || "",
      tax_id: company?.tax_id || "",
      phone: company?.phone || ""
    });
  };

  const handleCancelCompanyEdit = () => {
    resetCompanyForm();
    setEditMode(false);
  };

  const handleToggleTargetMarket = (marketCode: string) => {
    const currentPlan = normalizeSubscriptionPlan(
      subscriptionInfo.plan || company?.current_plan || "free",
      "free"
    );
    const currentPlanFamily = getSubscriptionPlanFamily(currentPlan);

    setFormData((prev) => {
      if (currentPlanFamily === "trial") return prev;

      const alreadySelected = prev.target_markets.includes(marketCode);
      const nextMarkets = alreadySelected ?
      prev.target_markets.filter((code) => code !== marketCode) :
      [...prev.target_markets, marketCode];

      return {
        ...prev,
        target_markets: normalizeTargetMarkets(nextMarkets)
      };
    });
  };

  const loadCompany = React.useCallback(async (
    showLoader = true,
    forceSubscriptionRefresh = false
  ) => {
    if (showLoader) {
      setLoading(true);
    }

    if (!user || user.user_type === "b2c") {
      setUsageLimits(null);
      setLoading(false);
      return;
    }

    // Demo sessions have no real auth tokens; the demo API adapter serves the
    // subscription/usage payload locally, so allow demo through the token gate.
    const hasToken = Boolean(
      authTokenStore.getAccessToken() || authTokenStore.getRefreshToken()
    );
    if (!hasToken && !isDemoSession) {
      setUsageLimits(null);
      setLoading(false);
      return;
    }

    try {
      const subscriptionResult = await getSubscriptionApiPayload<SubscriptionData>({
        force: forceSubscriptionRefresh
      }).
      then((data) => ({ status: "fulfilled" as const, value: data })).
      catch((reason) => ({ status: "rejected" as const, reason }));
      let accountCreatedAtFromApi: string | null = null;
      let companyPlanFromAccount: string | null = null;

      if (ACCOUNT_ENDPOINT_ENABLED) {
        const accountResult = await api.
        get<AccountData>("/account", { disableResponseCache: true }).
        then((data) => ({ status: "fulfilled" as const, value: data })).
        catch((reason) => ({ status: "rejected" as const, reason }));

        if (accountResult.status === "fulfilled") {
          const account = accountResult.value;
          const companyData = account.company || null;
          accountCreatedAtFromApi = account.profile?.created_at || companyData?.created_at || null;
          companyPlanFromAccount = companyData?.current_plan || null;
          setCompany(companyData);
          setAccountCreatedAt(accountCreatedAtFromApi);
          setFormData((prev) => ({
            ...prev,
            name: companyData?.name || "",
            business_type: companyData?.business_type || "brand",
            domestic_market: normalizeDomesticMarketCode(
              companyData?.domestic_market,
              companyData?.target_markets || []
            ),
            target_markets: normalizeTargetMarkets(companyData?.target_markets || []),
            address: companyData?.address || "",
            tax_id: companyData?.tax_id || "",
            phone: companyData?.phone || ""
          }));
        } else {
          setCompany(null);
          setAccountCreatedAt(null);
        }
      } else {
        setCompany(null);
        setAccountCreatedAt(null);
      }

      if (subscriptionResult.status === "fulfilled") {
        const subscription = subscriptionResult.value;
        const resolvedSubscription = resolveSubscriptionState(
          subscription,
          {
            fallbackPlan: companyPlanFromAccount || null,
            fallbackTrialStartedAt: accountCreatedAtFromApi
          }
        );
        const planFromSubscription = resolvedSubscription.plan;
        const normalizedPlan = normalizeSubscriptionPlan(planFromSubscription, "free");
        const isTrialSubscriptionPlan =
          getSubscriptionPlanFamily(normalizedPlan) === "trial";
        const usage = subscription.usage;
        const limits = subscription.limits;
        const productsUsed = usage?.products ?? usage?.products_count ?? 0;
        const membersUsed = usage?.members ?? usage?.members_count ?? 0;
        const apiCallsUsed =
          usage?.api_calls_this_month ?? usage?.api_calls_used ?? 0;
        const productsLimitFromApi =
          limits?.products ?? usage?.products_limit ?? 0;
        const membersLimitFromApi =
          limits?.members ?? usage?.members_limit ?? 0;
        const apiCallsLimitFromApi =
          limits?.api_calls_per_month ?? usage?.api_calls_limit ?? 0;

        setUsageLimits({
          productsUsed,
          productsLimit:
            isTrialSubscriptionPlan ? TRIAL_PRODUCTS_LIMIT : productsLimitFromApi,
          membersUsed:
            isTrialSubscriptionPlan ? Math.max(membersUsed, 1) : membersUsed,
          membersLimit:
            isTrialSubscriptionPlan ? TRIAL_MEMBERS_LIMIT : membersLimitFromApi,
          apiCallsUsed,
          apiCallsLimit: apiCallsLimitFromApi
        });
        setCompany((prev) =>
        prev ?
        {
          ...prev,
          current_plan:
          planFromSubscription ||
          prev.current_plan
        } :
        prev
        );

        setSubscriptionInfo({
          plan: planFromSubscription,
          trialStartedAt: resolvedSubscription.trialStartedAt,
          trialEndsAt: resolvedSubscription.trialEndsAt,
          trialExpired: resolvedSubscription.trialExpired,
          trialDaysRemaining: resolvedSubscription.trialDaysRemaining,
          standardStartedAt: resolvedSubscription.standardStartedAt,
          standardExpiresAt: resolvedSubscription.standardExpiresAt,
          standardExpired: resolvedSubscription.standardExpired,
          standardDaysRemaining: resolvedSubscription.standardDaysRemaining
        });

        if (typeof window !== "undefined") {
          writeSubscriptionLockState({
            current_plan: planFromSubscription,
            trial_ends_at: resolvedSubscription.trialEndsAt,
            trial_expired: resolvedSubscription.trialExpired,
            features_locked: resolvedSubscription.featuresLocked
          });
        }
      } else {
        setUsageLimits(null);
        const fallbackPlan = companyPlanFromAccount || null;
        const fallbackResolved = resolveSubscriptionState(null, {
          fallbackPlan,
          fallbackTrialStartedAt: accountCreatedAtFromApi
        });

        setSubscriptionInfo({
          plan: fallbackResolved.plan,
          trialStartedAt: fallbackResolved.trialStartedAt,
          trialEndsAt: fallbackResolved.trialEndsAt,
          trialExpired: fallbackResolved.trialExpired,
          trialDaysRemaining: fallbackResolved.trialDaysRemaining,
          standardStartedAt: fallbackResolved.standardStartedAt,
          standardExpiresAt: fallbackResolved.standardExpiresAt,
          standardExpired: fallbackResolved.standardExpired,
          standardDaysRemaining: fallbackResolved.standardDaysRemaining
        });

        if (typeof window !== "undefined") {
          writeSubscriptionLockState({
            current_plan: fallbackResolved.plan,
            trial_ends_at: fallbackResolved.trialEndsAt,
            trial_expired: fallbackResolved.trialExpired,
            features_locked: fallbackResolved.featuresLocked
          });
        }
      }
    } catch (error) {
      console.error("Error fetching company:", error);
    } finally {
      setLoading(false);
    }
  }, [user, isDemoSession]);

  useEffect(() => {
    setPersonalForm({
      full_name: user?.full_name?.trim() || "",
      email: user?.email?.trim() || ""
    });
  }, [user?.email, user?.full_name]);

  useEffect(() => {
    void loadCompany(true);
  }, [loadCompany]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const handleProductUsageUpdated = () => {
      void loadCompany(false, true);
    };

    const handleWindowFocus = () => {
      void loadCompany(false);
    };

    window.addEventListener(PRODUCT_USAGE_UPDATED_EVENT, handleProductUsageUpdated);
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.removeEventListener(PRODUCT_USAGE_UPDATED_EVENT, handleProductUsageUpdated);
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [loadCompany]);

  const handlePersonalSave = async () => {
    const email = personalForm.email.trim();
    const fullName = personalForm.full_name.trim();

    if (!fullName) {
      toast.error(t("validationFullNameRequired"));
      return;
    }

    if (!email) {
      toast.error(t("validationEmailRequired"));
      return;
    }

    setPersonalSaving(true);
    try {
      const updated = await api.put<{
        email?: string;
        full_name?: string;
      }>("/account/profile", {
        full_name: fullName,
        email
      });

      updateUser({
        full_name:
        typeof updated?.full_name === "string" && updated.full_name.trim() ?
        updated.full_name :
        fullName,
        email:
        typeof updated?.email === "string" && updated.email.trim() ?
        updated.email :
        email
      });
      await refreshUser();
      setPersonalEditMode(false);
      toast.success(t("personalUpdateSuccess"));
    } catch (error) {
      console.error("Error saving personal profile:", error);
      toast.error(error instanceof Error ? error.message : t("updateError"));
    } finally {
      setPersonalSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordForm.current_password || !passwordForm.new_password) {
      toast.error(t("validationPasswordRequired"));
      return;
    }

    if (passwordForm.new_password.length < 8) {
      toast.error(t("validationPasswordMinLength"));
      return;
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error(t("validationPasswordConfirmMismatch"));
      return;
    }

    setPasswordSaving(true);
    try {
      await api.post("/account/change-password", {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
        confirm_password: passwordForm.confirm_password
      });

      setPasswordDialogOpen(false);
      setPasswordForm({
        current_password: "",
        new_password: "",
        confirm_password: ""
      });
      toast.success(t("passwordChangeSuccess"));
    } catch (error) {
      console.error("Error changing password:", error);
      toast.error(error instanceof Error ? error.message : t("changePasswordUnavailable"));
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleCancelPersonalEdit = () => {
    setPersonalEditMode(false);
    setPersonalForm({
      full_name: user?.full_name?.trim() || "",
      email: user?.email?.trim() || ""
    });
  };

  const getUsagePercentage = (used: number, limit: number) => {
    if (limit <= 0) return 0;
    return Math.min(100, Math.max(0, used / limit * 100));
  };

  const handleUpgradeNow = () => {
    if (!company?.id) {
      toast.error("Tài khoản chưa có thông tin công ty. Vui lòng hoàn tất onboarding trước.");
      router.push("/onboarding");
      return;
    }
    router.push("/billing");
  };

  const handleBuyStandard = async () => {
    if (!company?.id) return;
    setPurchasing(true);
    try {
      const res = await api.post<PaymentSessionData>(
        '/subscription/upgrade',
        {
          target_plan: 'standard',
          billing_cycle: 'monthly',
          payment_provider: 'vnpay',
          standard_sku_limit: selectedSku,
        }
      );
      const url = res?.payment_url ?? res?.vnpay_url ?? res?.checkout_url;
      if (url) {
        const currentStandardLimit = activePlanFamily === 'standard' ? (usageLimits?.productsLimit ?? 0) : 0;
        const expectedProductsLimit = currentStandardLimit + selectedSku;
        sessionStorage.setItem('weavecarbon_pending_upgrade_plan', 'standard');
        sessionStorage.setItem('weavecarbon_pending_upgrade_display_plan', 'standard');
        sessionStorage.setItem('weavecarbon_pending_upgrade_expected_products_limit', String(expectedProductsLimit));
        if (res?.session_id) {
          sessionStorage.setItem('weavecarbon_pending_upgrade_session_id', res.session_id);
        }
        window.location.href = url;
      }
    } catch {
      // noop
    } finally {
      setPurchasing(false);
    }
  };

  const toDisplayDate = (value: string | null) => {
    if (!value) return t("notUpdated");
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return t("notUpdated");
    return parsed.toLocaleDateString(displayLocale);
  };
  const activePlan = normalizeSubscriptionPlan(
    subscriptionInfo.plan || company?.current_plan || "free",
    "free"
  );
  const activePlanFamily = getSubscriptionPlanFamily(activePlan);
  const isTrialPlan = activePlanFamily === "trial";
  const effectiveTargetMarkets = isTrialPlan ? [] : selectedTargetMarkets;
  const activeStandardSkuLimit =
    getStandardSkuLimitFromPlan(activePlan) ??
    (activePlanFamily === "standard" && usageLimits?.productsLimit ?
      usageLimits.productsLimit :
      null);
  const activePlanLabel =
    isTrialPlan ?
      "TRIAL" :
    activePlanFamily === "standard" ?
      "STANDARD" :
      activePlan.toUpperCase();
  const subscriptionNoticeLabel =
    isTrialPlan ?
      subscriptionInfo.trialExpired ?
        `${tPricing("trialExpiredBadge")} ${toDisplayDate(subscriptionInfo.trialEndsAt)}` :
      subscriptionInfo.trialDaysRemaining === null ?
        tPricing("trialPendingHint") :
        tPricing("trialRemainingHint", {
          days: subscriptionInfo.trialDaysRemaining,
          suffix: ""
        }) :
    activePlanFamily === "standard" ?
      subscriptionInfo.standardExpired ?
        `Starter \u0111\u00e3 h\u1ebft h\u1ea1n${activeStandardSkuLimit ? ` - ${activeStandardSkuLimit} SKU` : ""}` :
      subscriptionInfo.standardDaysRemaining === null ?
        `Starter \u0111ang ho\u1ea1t \u0111\u1ed9ng${activeStandardSkuLimit ? ` - ${activeStandardSkuLimit} SKU` : ""}` :
        `C\u00f2n ${subscriptionInfo.standardDaysRemaining} ng\u00e0y${activeStandardSkuLimit ? ` - ${activeStandardSkuLimit} SKU` : ""}` :
      "G\u00f3i Pro \u0111ang ho\u1ea1t \u0111\u1ed9ng";
  if (!canAccessSystemSettings) {
    return null;
  }

  const handleSave = async () => {
    if (!company) return;

    setSaving(true);
    try {
      await api.put("/account/company", {
        name: formData.name,
        business_type: formData.business_type,
        domestic_market: selectedDomesticMarket,
        target_markets: effectiveTargetMarkets,
        address: formData.address || null,
        tax_id: formData.tax_id || null,
        phone: formData.phone || null
      });

      toast.success(t("updateSuccess"));
      setEditMode(false);
      setCompany((prev) =>
      prev ?
        {
          ...prev,
          name: formData.name,
          business_type: formData.business_type,
          domestic_market: selectedDomesticMarket,
          target_markets: effectiveTargetMarkets,
          address: formData.address || null,
          tax_id: formData.tax_id || null,
          phone: formData.phone || null
        } :
      null
      );
      } catch (error) {
      console.error("Error saving company:", error);
      toast.error(t("updateError"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-lg border border-slate-200 bg-slate-100/70 animate-pulse" />
        <div className="h-32 rounded-lg border border-slate-200 bg-slate-100/70 animate-pulse" />
      </div>);

  }

  return (
    <>
    <div className="space-y-4">
      <Card className="overflow-hidden border border-indigo-200 border-l-4 border-l-indigo-500">
        <CardHeader className="rounded-t-[inherit] border-b border-indigo-200 bg-indigo-50 p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl text-indigo-900">
                <User className="w-5 h-5 text-indigo-700" />
                {t("personalInfo")}
              </CardTitle>
              <CardDescription className="text-indigo-800/80">
                {t("personalInfoDesc")}
              </CardDescription>
            </div>
            <div className="w-full md:w-auto">
              {!personalEditMode ?
              <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0 md:flex-wrap md:justify-end">
                  <Button
                  size="sm"
                  variant="outline"
                  className="w-full md:w-auto gap-2 border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                  type="button"
                  onClick={() => setPersonalEditMode(true)}>

                    {t("edit")}
                  </Button>
                  <Button
                  size="sm"
                  variant="outline"
                  className="w-full md:w-auto gap-2 border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                  type="button"
                  onClick={() => setPasswordDialogOpen(true)}>

                    <KeyRound className="w-4 h-4 shrink-0" />
                    {t("changePassword")}
                  </Button>
                </div> :

              <>
                  <div className="flex gap-2">
                    <Button
                    size="sm"
                    variant="ghost"
                    className="text-slate-700 hover:bg-slate-200"
                    onClick={handleCancelPersonalEdit}>

                      <X className="w-4 h-4 mr-1" /> {t("cancel")}
                    </Button>
                    <Button
                    size="sm"
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={handlePersonalSave}
                    disabled={personalSaving}>

                      <Save className="w-4 h-4 mr-1" /> {t("save")}
                    </Button>
                    <Button
                    size="sm"
                    variant="outline"
                    className="gap-2 border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                    type="button"
                    onClick={() => setPasswordDialogOpen(true)}>

                      <KeyRound className="w-4 h-4" />
                      {t("changePassword")}
                    </Button>
                  </div>
                </>
              }
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-4">
          <div className={`grid gap-3 ${isTrialPlan ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
            <div className="space-y-1.5">
              <Label>{t("fullName")}</Label>
              <Input
                value={personalEditMode ? personalForm.full_name : user?.full_name?.trim() || t("notUpdated")}
                className={`border-slate-300 text-slate-800 ${personalEditMode ? "bg-white" : "bg-slate-100 disabled:text-slate-800 disabled:opacity-100"}`}
                disabled={!personalEditMode}
                onChange={(e) =>
                setPersonalForm((prev) => ({ ...prev, full_name: e.target.value }))
                } />

            </div>
            <div className="space-y-1.5">
              <Label>{t("email")}</Label>
              <Input
                value={personalEditMode ? personalForm.email : user?.email?.trim() || t("noEmail")}
                className={`border-slate-300 text-slate-800 ${personalEditMode ? "bg-white" : "bg-slate-100 disabled:text-slate-800 disabled:opacity-100"}`}
                disabled={!personalEditMode}
                onChange={(e) =>
                setPersonalForm((prev) => ({ ...prev, email: e.target.value }))
                } />

            </div>
            <div className="space-y-1.5">
              <Label>{t("accountCreated")}</Label>
              <Input
                value={createdDateLabel}
                className="border-slate-300 bg-slate-100 text-slate-800 disabled:text-slate-800 disabled:opacity-100"
                disabled />

            </div>
          </div>
        </CardContent>
      </Card>

      <WorkspaceProfileCard company={company} isDemo={isDemoSession} />

      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent className="border border-slate-200 bg-white">
          <DialogHeader>
            <DialogTitle>{t("changePassword")}</DialogTitle>
            <DialogDescription>
              {t("changePasswordDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("currentPassword")}</Label>
              <Input
                type="password"
                value={passwordForm.current_password}
                onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  current_password: e.target.value
                }))
                }
                className="border-slate-300 bg-white" />
            </div>
            <div className="space-y-2">
              <Label>{t("newPassword")}</Label>
              <Input
                type="password"
                value={passwordForm.new_password}
                onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  new_password: e.target.value
                }))
                }
                className="border-slate-300 bg-white" />
            </div>
            <div className="space-y-2">
              <Label>{t("confirmNewPassword")}</Label>
              <Input
                type="password"
                value={passwordForm.confirm_password}
                onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  confirm_password: e.target.value
                }))
                }
                className="border-slate-300 bg-white" />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setPasswordDialogOpen(false)}
              disabled={passwordSaving}>
              {t("cancel")}
            </Button>
            <Button
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={handleChangePassword}
              disabled={passwordSaving}>
              {t("changePassword")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card className="overflow-hidden border border-emerald-200 border-l-4 border-l-emerald-500">
        <CardHeader className="rounded-t-[inherit] border-b border-emerald-200 bg-emerald-50 p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl text-emerald-900">
                <Building2 className="w-5 h-5 text-emerald-700" />
                {t("companyInfo")}
              </CardTitle>
              <CardDescription className="text-emerald-800/80">
                {t("companyInfoDesc")}
              </CardDescription>
            </div>
            {!editMode ?
            <Button
              size="sm"
              variant="outline"
              className="w-fit self-start md:self-auto border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
              onClick={() => setEditMode(true)}>

                {t("edit")}
              </Button> :

            <div className="flex gap-2">
                <Button
                size="sm"
                variant="ghost"
                className="text-slate-700 hover:bg-slate-200"
                onClick={handleCancelCompanyEdit}>

                  <X className="w-4 h-4 mr-1" /> {t("cancel")}
                </Button>
                <Button
                size="sm"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={handleSave}
                disabled={saving}>

                  <Save className="w-4 h-4 mr-1" /> {t("save")}
                </Button>
              </div>
            }
          </div>
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>{t("companyName")}</Label>
              {editMode ?
              <Input
                value={formData.name}
                className="border-slate-300 bg-white"
                onChange={(e) =>
                setFormData((prev) => ({ ...prev, name: e.target.value }))
                } /> :


              <p className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm text-slate-800">
                  {company?.name || t("notUpdated")}
                </p>
              }
            </div>

            <div className="space-y-1.5">
              <Label>{t("businessType")}</Label>
              {editMode ?
              <Select
                value={formData.business_type}
                onValueChange={(value: "shop_online" | "brand" | "factory") =>
                setFormData((prev) => ({ ...prev, business_type: value }))
                }>

                  <SelectTrigger className="border-slate-300 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="brand">{t("businessTypeBrand")}</SelectItem>
                    <SelectItem value="factory">
                      {t("businessTypeFactory")}
                    </SelectItem>
                    <SelectItem value="shop_online">
                      {t("businessTypeShop")}
                    </SelectItem>
                  </SelectContent>
                </Select> :

              <p className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm text-slate-800">
                  {businessTypeLabel}
                </p>
              }
            </div>

            <div className="space-y-1.5">
              <Label>{t("domesticMarket")}</Label>
              {editMode ?
                <Select
                  value={selectedDomesticMarket}
                  onValueChange={(value) =>
                    setFormData((prev) => ({ ...prev, domestic_market: value }))
                  }>
                  <SelectTrigger className="border-slate-300 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TARGET_MARKET_OPTIONS.map((option) => (
                      <SelectItem key={option.code} value={option.code}>
                        {formatTargetMarketLabel(option.code, "vi")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select> :
                <p className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm text-slate-800">
                  {formatTargetMarketLabel(
                    normalizeDomesticMarketCode(
                      company?.domestic_market,
                      company?.target_markets || []
                    ),
                    "vi"
                  )}
                </p>
              }
            </div>

            <div className="space-y-1.5">
              <Label>{t("targetMarkets")}</Label>
              {editMode ?
                isTrialPlan ?
                  <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    {t("trialDomesticOnlyHint")}
                  </p> :
                  <div className="flex flex-wrap gap-2">
                    {TARGET_MARKET_OPTIONS.map((option) => {
                      const isSelected = effectiveTargetMarkets.includes(option.code);

                      return (
                        <button
                          key={option.code}
                          type="button"
                          onClick={() => handleToggleTargetMarket(option.code)}
                          className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                            isSelected ?
                              "border-emerald-500 bg-emerald-600 text-white" :
                              "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                          }`}>
                          {option.code}
                        </button>
                      );
                    })}
                  </div> :
                effectiveTargetMarkets.length > 0 ?
                  <div className="flex flex-wrap gap-2 rounded border border-slate-300 bg-slate-100 px-3 py-2">
                    {effectiveTargetMarkets.map((marketCode) => (
                      <span
                        key={marketCode}
                        className="inline-flex items-center rounded-full border border-slate-300 bg-white px-2 py-0.5 text-xs text-slate-700">
                        {formatTargetMarketLabel(marketCode, "vi")}
                      </span>
                    ))}
                  </div> :
                  <p className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm text-slate-800">
                    {isTrialPlan ? t("trialDomesticOnlyHint") : t("targetMarketsEmpty")}
                  </p>
              }
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label>Địa chỉ nhà máy / cơ sở</Label>
              {editMode ?
              <Input
                value={formData.address}
                className="border-slate-300 bg-white"
                placeholder="VD: 123 Đường ABC, Quận 1, TP.HCM"
                onChange={(e) =>
                setFormData((prev) => ({ ...prev, address: e.target.value }))
                } /> :
              <p className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm text-slate-800">
                  {company?.address || <span className="text-slate-400 italic">{t("notUpdated")}</span>}
                </p>
              }
            </div>

            <div className="space-y-1.5">
              <Label>Mã số thuế / EORI</Label>
              {editMode ?
              <Input
                value={formData.tax_id}
                className="border-slate-300 bg-white"
                placeholder="VD: 0123456789"
                onChange={(e) =>
                setFormData((prev) => ({ ...prev, tax_id: e.target.value }))
                } /> :
              <p className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm text-slate-800">
                  {company?.tax_id || <span className="text-slate-400 italic">{t("notUpdated")}</span>}
                </p>
              }
            </div>

            <div className="space-y-1.5">
              <Label>Số điện thoại</Label>
              {editMode ?
              <Input
                value={formData.phone}
                className="border-slate-300 bg-white"
                placeholder="VD: 028 1234 5678"
                onChange={(e) =>
                setFormData((prev) => ({ ...prev, phone: e.target.value }))
                } /> :
              <p className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm text-slate-800">
                  {company?.phone || <span className="text-slate-400 italic">{t("notUpdated")}</span>}
                </p>
              }
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label>{t("servicePlan")}</Label>
              <p className="rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm text-slate-800">
                {activePlanLabel}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden border border-amber-200 border-l-4 border-l-amber-500">
        <CardHeader className="rounded-t-[inherit] border-b border-amber-200 bg-amber-50 p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl text-amber-900">
                <Zap className="w-5 h-5 text-amber-700" />
                {t("usageLimits")}
              </CardTitle>
              <CardDescription className="text-amber-800/80">
                {t("usageLimitsDesc")}
              </CardDescription>
            </div>
            <p className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 whitespace-nowrap">{subscriptionNoticeLabel}</p>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-6">
          <div className="grid gap-4 md:grid-cols-3">
            {/* Products Limit Card */}
            <div className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-300 transition-colors">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">📦</span>
                  <h3 className="font-medium text-slate-900">{t("products")}</h3>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded-md ${
                  getUsagePercentage(usageLimits?.productsUsed || 0, usageLimits?.productsLimit || 0) > 80
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {getUsagePercentage(usageLimits?.productsUsed || 0, usageLimits?.productsLimit || 0) > 80 ? 'CAUTION' : 'OK'}
                </span>
              </div>
              <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full transition-all ${
                    getUsagePercentage(usageLimits?.productsUsed || 0, usageLimits?.productsLimit || 0) > 80
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${getUsagePercentage(
                      usageLimits?.productsUsed || 0,
                      usageLimits?.productsLimit || 0
                    )}%`
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-slate-600">
                  <span className="font-semibold text-slate-900">{usageLimits?.productsUsed || 0}</span>
                  <span className="text-slate-500">
                    {" / "}
                    {(usageLimits?.productsLimit ?? 0) < 0 ? "Không giới hạn" : usageLimits?.productsLimit || 0}
                  </span>
                </span>
                <span className="font-medium text-slate-600">
                  {(usageLimits?.productsLimit ?? 0) < 0
                    ? "∞"
                    : `${Math.round(getUsagePercentage(usageLimits?.productsUsed || 0, usageLimits?.productsLimit || 0))}%`}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {(usageLimits?.productsLimit ?? 0) < 0
                  ? "Không giới hạn sản phẩm"
                  : `Còn ${Math.max(0, (usageLimits?.productsLimit || 0) - (usageLimits?.productsUsed || 0))} sản phẩm`}
              </p>
            </div>

            {/* Members Limit Card */}
            <div className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-300 transition-colors">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">👥</span>
                  <h3 className="font-medium text-slate-900">{t("members")}</h3>
                </div>
                <span className={`text-xs font-semibold px-2 py-1 rounded-md ${
                  getUsagePercentage(usageLimits?.membersUsed || 0, usageLimits?.membersLimit || 0) > 80
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {getUsagePercentage(usageLimits?.membersUsed || 0, usageLimits?.membersLimit || 0) > 80 ? 'CAUTION' : 'OK'}
                </span>
              </div>
              <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full transition-all ${
                    getUsagePercentage(usageLimits?.membersUsed || 0, usageLimits?.membersLimit || 0) > 80
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${getUsagePercentage(
                      usageLimits?.membersUsed || 0,
                      usageLimits?.membersLimit || 0
                    )}%`
                  }}
                />
              </div>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-slate-600">
                  <span className="font-semibold text-slate-900">{usageLimits?.membersUsed || 0}</span>
                  <span className="text-slate-500"> / {usageLimits?.membersLimit || 0}</span>
                </span>
                <span className="font-medium text-slate-600">
                  {Math.round(getUsagePercentage(usageLimits?.membersUsed || 0, usageLimits?.membersLimit || 0))}%
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Còn {Math.max(0, (usageLimits?.membersLimit || 0) - (usageLimits?.membersUsed || 0))} thành viên
              </p>
            </div>

            {/* API Calls Limit Card */}
            {!isTrialPlan && (
              <div className="rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-300 transition-colors">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">⚡</span>
                    <h3 className="font-medium text-slate-900">{t("apiCalls")}</h3>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-1 rounded-md ${
                    getUsagePercentage(usageLimits?.apiCallsUsed || 0, usageLimits?.apiCallsLimit || 0) > 80
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {getUsagePercentage(usageLimits?.apiCallsUsed || 0, usageLimits?.apiCallsLimit || 0) > 80 ? 'CAUTION' : 'OK'}
                  </span>
                </div>
                <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full transition-all ${
                      getUsagePercentage(usageLimits?.apiCallsUsed || 0, usageLimits?.apiCallsLimit || 0) > 80
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{
                      width: `${getUsagePercentage(
                        usageLimits?.apiCallsUsed || 0,
                        usageLimits?.apiCallsLimit || 0
                      )}%`
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-slate-600">
                    <span className="font-semibold text-slate-900">{(usageLimits?.apiCallsUsed || 0).toLocaleString(displayLocale)}</span>
                    <span className="text-slate-500">
                      {" / "}
                      {(usageLimits?.apiCallsLimit ?? 0) < 0
                        ? "Không giới hạn"
                        : (usageLimits?.apiCallsLimit || 0).toLocaleString(displayLocale)}
                    </span>
                  </span>
                  <span className="font-medium text-slate-600">
                    {(usageLimits?.apiCallsLimit ?? 0) < 0
                      ? "∞"
                      : `${Math.round(getUsagePercentage(usageLimits?.apiCallsUsed || 0, usageLimits?.apiCallsLimit || 0))}%`}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {(usageLimits?.apiCallsLimit ?? 0) < 0
                    ? "Không giới hạn API calls"
                    : `Còn ${Math.max(0, (usageLimits?.apiCallsLimit || 0) - (usageLimits?.apiCallsUsed || 0)).toLocaleString(displayLocale)} API calls`}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {/* On Standard the same checkout adds 30 days and 20 SKU, so it is a top-up, not an upgrade. */}
              <p className="font-semibold text-slate-900">
                {activePlanFamily === "standard" ? "Gia hạn hoặc mua thêm SKU" : t("upgradeTitle")}
              </p>
              <p className="text-sm text-slate-600">
                {activePlanFamily === "standard"
                  ? "Cộng thêm 30 ngày sử dụng và 20 SKU vào gói Standard hiện tại."
                  : t("upgradeDesc")}
              </p>
            </div>
            <Button
              size="sm"
              className="w-full bg-emerald-600 text-white hover:bg-emerald-700 sm:w-auto"
              onClick={handleUpgradeNow}
            >
              {activePlanFamily === "standard" ? "Mua thêm" : t("upgradeNow")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>

    <Dialog open={showStandardModal} onOpenChange={setShowStandardModal}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Thanh toán gói {PRICING_PLANS.starter.name}</DialogTitle>
          <DialogDescription>
            30 ngày sử dụng, cộng thêm 20 SKU vào giới hạn hiện tại.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {SKU_TIERS.map((tier) => (
            <button
              key={tier.value}
              type="button"
              onClick={() => setSelectedSku(tier.value)}
              className={`w-full flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors ${
                selectedSku === tier.value
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    selectedSku === tier.value ? 'border-primary' : 'border-slate-300'
                  }`}
                >
                  {selectedSku === tier.value && (
                    <div className="w-2 h-2 rounded-full bg-primary" />
                  )}
                </div>
                <span className="font-medium text-sm">{tier.label}</span>
              </div>
              <span className="text-sm font-semibold text-primary">{tier.price}</span>
            </button>
          ))}
        </div>

        <DialogFooter className="flex gap-2 pt-1 sm:justify-start">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => setShowStandardModal(false)}
            disabled={purchasing}
          >
            Huỷ
          </Button>
          <Button
            className="flex-1 bg-primary hover:bg-primary/90"
            onClick={handleBuyStandard}
            disabled={purchasing}
          >
            {purchasing ? (
              <span className="flex items-center gap-2">
                <Clock className="w-4 h-4 animate-spin" />
                Đang xử lý…
              </span>
            ) : (
              'Xác nhận thanh toán'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>);

};

export default SystemSettings;
