"use client";

import { useCallback, useState, useSyncExternalStore } from "react";

/**
 * "Ghi nhớ đăng nhập" trên form đăng nhập: đọc localStorage qua useSyncExternalStore (không lệch HTML
 * server/client), chỉ ghi khi người dùng đổi lựa chọn hoặc đăng nhập thành công.
 */

export const REMEMBER_EMAIL_KEY = "weavecarbon_auth_email";
export const REMEMBER_ME_KEY = "weavecarbon_auth_remember_me";

const read = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string | null) => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
};

const subscribe = (callback: () => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key === REMEMBER_EMAIL_KEY || event.key === REMEMBER_ME_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
};

const readStoredEmail = () => read(REMEMBER_EMAIL_KEY) ?? "";
const readStoredRememberMe = () => read(REMEMBER_ME_KEY) === "1";

export function useRememberedLogin() {
  const storedEmail = useSyncExternalStore(subscribe, readStoredEmail, () => "");
  const storedRememberMe = useSyncExternalStore(subscribe, readStoredRememberMe, () => false);
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [rememberDraft, setRememberDraft] = useState<boolean | null>(null);

  const rememberMe = rememberDraft ?? storedRememberMe;

  const setEmail = useCallback((value: string) => setEmailDraft(value), []);

  const setRememberMe = useCallback((value: boolean) => {
    setRememberDraft(value);
    write(REMEMBER_ME_KEY, value ? "1" : "0");
    if (!value) write(REMEMBER_EMAIL_KEY, null);
  }, []);

  /** Gọi sau khi đăng nhập thành công. */
  const rememberEmail = useCallback(
    (value: string) => {
      if (rememberMe) write(REMEMBER_EMAIL_KEY, value.trim());
    },
    [rememberMe]
  );

  return { email: emailDraft ?? storedEmail, setEmail, rememberMe, setRememberMe, rememberEmail };
}
