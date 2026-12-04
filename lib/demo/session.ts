"use client";

import {
  DEMO_DATA_VERSION,
  DEMO_SCENARIO,
  DEMO_SESSION_STORAGE_KEY,
} from "@/lib/demo/constants";
import { DemoSessionSchema, type DemoSession } from "@/lib/demo/schema";
import { ensureDemoDataset } from "@/lib/demo/storage";

const isBrowser = () => typeof window !== "undefined";

const getSessionStorage = (): Storage | null => {
  if (!isBrowser()) return null;
  try {
    if (window.sessionStorage) return window.sessionStorage;
  } catch {
    // ignore
  }
  try {
    if (window.localStorage) return window.localStorage;
  } catch {
    return null;
  }
  return null;
};

const validateSession = (session: unknown): DemoSession => {
  const parsed = DemoSessionSchema.safeParse(session);
  if (!parsed.success) {
    throw new Error("Invalid demo session.");
  }
  return parsed.data;
};

export const createDemoSession = (): DemoSession => {
  const dataset = ensureDemoDataset();
  return {
    version: DEMO_DATA_VERSION,
    scenario: DEMO_SCENARIO,
    startedAt: new Date().toISOString(),
    user: dataset.user,
    company: dataset.company,
  };
};

export const readDemoSession = (): DemoSession | null => {
  const storage = getSessionStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(DEMO_SESSION_STORAGE_KEY);
    if (!raw) return null;
    return validateSession(JSON.parse(raw));
  } catch {
    return null;
  }
};

export const writeDemoSession = (session: DemoSession) => {
  const storage = getSessionStorage();
  if (!storage) return session;
  const normalized = validateSession(session);
  storage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
};

export const clearDemoSession = () => {
  if (!isBrowser()) return;
  try {
    window.sessionStorage?.removeItem(DEMO_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    window.localStorage?.removeItem(DEMO_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
};

export const ensureDemoSession = () => {
  const existing = readDemoSession();
  if (existing && existing.version === DEMO_DATA_VERSION) {
    return existing;
  }
  return writeDemoSession(createDemoSession());
};
