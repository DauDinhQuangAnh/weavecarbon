"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { workspaceApi } from "@/lib/aiReportsApi";
import { authTokenStore } from "@/lib/apiClient";
import {
  WORKSPACE_PROFILE_EVENT,
  deriveDefaultWorkspaceProfile,
  normalizeWorkspaceProfile,
  readWorkspaceProfile,
  writeWorkspaceProfile,
  type WorkspaceCompanySeed,
  type WorkspaceProfile,
} from "@/lib/workspace/workspaceProfile";

export function useWorkspaceProfile(
  company?: WorkspaceCompanySeed | null,
  isDemo = false
) {
  const companyId = company?.id ?? null;
  const businessType = company?.business_type ?? null;
  const domesticMarket = company?.domestic_market ?? null;
  const targetMarketsKey = Array.isArray(company?.target_markets)
    ? company.target_markets.join(",")
    : "";

  const seed = useMemo<WorkspaceCompanySeed | null>(
    () =>
      companyId || businessType || domesticMarket || targetMarketsKey
        ? {
            id: companyId,
            business_type: businessType,
            domestic_market: domesticMarket,
            target_markets: targetMarketsKey ? targetMarketsKey.split(",") : [],
          }
        : null,
    [companyId, businessType, domesticMarket, targetMarketsKey]
  );

  const [revision, setRevision] = useState(0);

  const profile = useMemo<WorkspaceProfile>(() => {
    void revision;
    return readWorkspaceProfile(seed, isDemo);
  }, [seed, isDemo, revision]);

  // Keep synced across components & browser tabs
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sync = () => setRevision((v) => v + 1);
    window.addEventListener(WORKSPACE_PROFILE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WORKSPACE_PROFILE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Best-effort hydration from backend guided state for real authenticated companies
  useEffect(() => {
    if (isDemo || !companyId || !authTokenStore.getAccessToken()) return;
    let alive = true;
    workspaceApi
      .getGuided()
      .then((guided) => {
        if (!alive || !guided?.workspaceProfile) return;
        const fallback = deriveDefaultWorkspaceProfile(seed, false);
        const merged = normalizeWorkspaceProfile(guided.workspaceProfile, fallback);
        writeWorkspaceProfile(merged, companyId, false);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [companyId, isDemo, seed]);

  const updateProfile = useCallback(
    (
      updater:
        | WorkspaceProfile
        | ((current: WorkspaceProfile) => WorkspaceProfile)
    ) => {
      const current = readWorkspaceProfile(seed, isDemo);
      const next = typeof updater === "function" ? updater(current) : updater;
      const saved = writeWorkspaceProfile(next, companyId, isDemo);
      setRevision((v) => v + 1);
      if (!isDemo && companyId && authTokenStore.getAccessToken()) {
        void workspaceApi
          .updateGuided({ workspaceProfile: saved })
          .catch(() => undefined);
      }
    },
    [companyId, isDemo, seed]
  );

  return { profile, updateProfile };
}
