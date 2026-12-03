"use client";

import React, { useState, useEffect } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/apiClient";
import { getSubscriptionApiPayload } from "@/lib/subscriptionApi";
import { ACCOUNT_ENDPOINT_ENABLED } from "@/lib/env";
import {
  resolveSubscriptionState,
  type SubscriptionApiPayload
} from "@/lib/subscriptionState";
import { writeSubscriptionLockState } from "@/lib/subscriptionLockState";
import { Company } from "@/types/app.type";

interface DashboardSidebarShellProps {
  company: Company | null;
}

type AccountPayload = {
  company?: Company | null;
};

export default function DashboardSidebarShell({
  company
}: DashboardSidebarShellProps) {
  const { user, loading: authLoading, authStatus } = useAuth();
  const userId = user?.id || null;
  const userType = user?.user_type;
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [resolvedCompany, setResolvedCompany] = useState<Company | null>(
    company
  );
  const [resolvedPlan, setResolvedPlan] = useState<string | null>(
    company?.current_plan || null
  );
  const [accountCompanyChecked, setAccountCompanyChecked] = useState(Boolean(company));

  useEffect(() => {
    setMounted(true);


    const initializeSidebarState = () => {
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };

    initializeSidebarState();


    const handleToggle = () => {
      setSidebarOpen((prev) => !prev);
    };


    const handleResize = () => {

      if (window.innerWidth >= 1024) {

        setSidebarOpen(true);
      } else {

        setSidebarOpen(false);
      }
    };

    window.addEventListener("toggleSidebar", handleToggle);
    window.addEventListener("resize", handleResize);


    const handleCloseOnNavigation = () => {

      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    };

    window.addEventListener("sidebarNavigate", handleCloseOnNavigation);
    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      window.removeEventListener("toggleSidebar", handleToggle);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("sidebarNavigate", handleCloseOnNavigation);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, []);

  useEffect(() => {
    setResolvedCompany(company);
    setAccountCompanyChecked(Boolean(company));
  }, [company]);

  useEffect(() => {
    const companyPlan = (company?.current_plan || "").trim();
    if (!companyPlan) return;

    setResolvedPlan((prev) => prev || companyPlan);
  }, [company?.current_plan]);

  useEffect(() => {
    const companyPlan = (resolvedCompany?.current_plan || "").trim();
    if (!companyPlan) return;

    setResolvedPlan((prev) => prev || companyPlan);
  }, [resolvedCompany?.current_plan]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (resolvedPlan) return;
    try {
      const raw = localStorage.getItem("weavecarbon_subscription_lock_state");
      if (!raw) return;
      const parsed = JSON.parse(raw) as { current_plan?: string };
      const cachedPlan = (parsed.current_plan || "").trim();
      if (cachedPlan) {
        setResolvedPlan(cachedPlan);
      }
    } catch {

    }
  }, [resolvedPlan]);

  useEffect(() => {
    let cancelled = false;

    const loadCompany = async () => {
      if (company) {
        setAccountCompanyChecked(true);
        return;
      }

      if (authLoading || authStatus !== "authenticated" || !user) {
        setAccountCompanyChecked(true);
        return;
      }

      if (!ACCOUNT_ENDPOINT_ENABLED) {
        setAccountCompanyChecked(false);
        return;
      }

      try {
        const account = await api.get<AccountPayload>("/account", {
          cacheTags: ["account"],
          cacheTtlMs: 15_000
        });
        const nextCompany = account?.company || null;
        if (!cancelled) {
          setResolvedCompany(nextCompany);
          setAccountCompanyChecked(true);
          const accountPlan = (nextCompany?.current_plan || "").trim();
          if (accountPlan) {
            setResolvedPlan((prev) => prev || accountPlan);
          }
        }
      } catch {
        if (!cancelled) {
          setResolvedCompany(null);
          setAccountCompanyChecked(false);
        }
      }
    };

    loadCompany();

    return () => {
      cancelled = true;
    };
  }, [authLoading, authStatus, company, user]);

  useEffect(() => {
    let cancelled = false;

    const loadPlan = async () => {
      if (
        authLoading ||
        authStatus !== "authenticated" ||
        !userId ||
        userType === "b2c"
      ) return;

      try {
        const fallbackPlan =
          resolvedCompany?.current_plan || company?.current_plan || null;
        const subscription: SubscriptionApiPayload =
          await getSubscriptionApiPayload();
        const resolved = resolveSubscriptionState(subscription, {
          fallbackPlan
        });
        const nextPlan =
          resolved.plan === "free" && !fallbackPlan ? null : resolved.plan;

        if (!cancelled && nextPlan) {
          setResolvedPlan(nextPlan);
          writeSubscriptionLockState({
            current_plan: nextPlan,
            trial_ends_at: resolved.trialEndsAt,
            trial_expired: resolved.trialExpired,
            features_locked: resolved.featuresLocked
          });
        }
      } catch {

      }
    };

    void loadPlan();

    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    authStatus,
    company?.current_plan,
    resolvedCompany?.current_plan,
    userId,
    userType
  ]);

  const handleToggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(!sidebarOpen);
    }
  };


  if (!mounted) {
    return null;
  }

  const isAuthHydrating =
    authLoading || authStatus === "checking" || authStatus === "recovering";
  const companyLoading =
    Boolean(user) &&
    !resolvedCompany &&
    (isAuthHydrating || (ACCOUNT_ENDPOINT_ENABLED && !accountCompanyChecked));
  const companyConfirmedMissing =
    Boolean(user) &&
    !resolvedCompany &&
    accountCompanyChecked &&
    !isAuthHydrating;

  return (
    <DashboardSidebar
      company={resolvedCompany}
      companyLoading={companyLoading}
      companyConfirmedMissing={companyConfirmedMissing}
      profile={user}
      currentPlan={resolvedPlan}
      sidebarOpen={sidebarOpen}
      onToggleSidebar={handleToggleSidebar} />);


}
