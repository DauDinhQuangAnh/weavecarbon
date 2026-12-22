"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  readSubscriptionLockState,
  isSubscriptionLocked,
  SUBSCRIPTION_LOCK_STATE_CHANGED_EVENT,
  SUBSCRIPTION_LOCK_STATE_KEY
} from "@/lib/subscriptionLockState";

interface SubscriptionLockSnapshot {
  currentPlan: string | null;
  trialEndsAt: string | null;
  trialExpired: boolean;
  featuresLocked: boolean;
}

const EMPTY_SNAPSHOT: SubscriptionLockSnapshot = {
  currentPlan: null,
  trialEndsAt: null,
  trialExpired: false,
  featuresLocked: false
};

const readSnapshot = (): SubscriptionLockSnapshot => {
  const state = readSubscriptionLockState();
  return {
    currentPlan: state?.current_plan || null,
    trialEndsAt: state?.trial_ends_at || null,
    trialExpired: state?.trial_expired === true,
    featuresLocked: isSubscriptionLocked(state)
  };
};

const getSnapshot = () => JSON.stringify(readSnapshot());
const serverSnapshot = () => "";
const subscribe = (refresh: () => void) => {
  const storage = (event: StorageEvent) => {
    if (event.key === null || event.key === SUBSCRIPTION_LOCK_STATE_KEY) refresh();
  };
  const visibility = () => {
    if (document.visibilityState === "visible") refresh();
  };
  window.addEventListener("storage", storage);
  window.addEventListener("focus", refresh);
  window.addEventListener(SUBSCRIPTION_LOCK_STATE_CHANGED_EVENT, refresh);
  document.addEventListener("visibilitychange", visibility);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener("focus", refresh);
    window.removeEventListener(SUBSCRIPTION_LOCK_STATE_CHANGED_EVENT, refresh);
    document.removeEventListener("visibilitychange", visibility);
  };
};

export const useSubscriptionLock = () => {
  const serialized = useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
  const refresh = useCallback(() => {
    window.dispatchEvent(new Event(SUBSCRIPTION_LOCK_STATE_CHANGED_EVENT));
  }, []);
  return useMemo(() => {
    const snapshot: SubscriptionLockSnapshot = serialized ? JSON.parse(serialized) : EMPTY_SNAPSHOT;
    return { ...snapshot, hasHydrated: Boolean(serialized), refresh };
  }, [refresh, serialized]);
};
