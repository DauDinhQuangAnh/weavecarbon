"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setAppLanguage, useAppLanguage } from "@/lib/i18n/appLanguage";
import { landingMessages, type LandingLanguage } from "./landingMessages";

export type { LandingLanguage };

interface LandingLanguageContextValue {
  language: LandingLanguage;
  setLanguage: (language: LandingLanguage) => void;
  hasProvider: boolean;
}

const LandingLanguageContext = createContext<LandingLanguageContextValue>({
  language: "vi",
  setLanguage: () => {},
  hasProvider: false,
});

export function LandingLanguageProvider({ children }: { children: ReactNode }) {
  // Lựa chọn đã lưu (đọc qua useSyncExternalStore); `chosen` giữ lựa chọn trong phiên khi localStorage không dùng được.
  const saved = useAppLanguage();
  const [chosen, setChosen] = useState<LandingLanguage | null>(null);
  const language = chosen ?? saved;

  useEffect(() => {
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = "vi";
    };
  }, [language]);

  const setLanguage = useCallback((next: LandingLanguage) => {
    setAppLanguage(next);
    setChosen(next);
  }, []);

  const value = useMemo(() => ({ language, setLanguage, hasProvider: true }), [language, setLanguage]);

  return <LandingLanguageContext.Provider value={value}>{children}</LandingLanguageContext.Provider>;
}

export const useLandingLanguage = () => useContext(LandingLanguageContext);

const lookup = (tree: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((node, segment) => {
    if (node && typeof node === "object" && segment in (node as Record<string, unknown>)) {
      return (node as Record<string, unknown>)[segment];
    }
    return undefined;
  }, tree);

/** next-intl style translator for landing copy, switching between the VI and EN dictionaries. */
export function useLandingT(namespace: keyof (typeof landingMessages)["vi"]) {
  const { language } = useLandingLanguage();
  return useMemo(() => {
    const resolve = (key: string) => lookup(landingMessages[language][namespace], key);
    return Object.assign(
      (key: string) => {
        const value = resolve(key);
        return typeof value === "string" ? value : `${String(namespace)}.${key}`;
      },
      { has: (key: string) => typeof resolve(key) === "string" }
    );
  }, [language, namespace]);
}
