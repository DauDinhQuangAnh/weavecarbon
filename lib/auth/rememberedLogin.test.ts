// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REMEMBER_EMAIL_KEY, REMEMBER_ME_KEY, useRememberedLogin } from "@/lib/auth/rememberedLogin";

describe("useRememberedLogin", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("prefills the remembered email and checkbox from storage", () => {
    localStorage.setItem(REMEMBER_ME_KEY, "1");
    localStorage.setItem(REMEMBER_EMAIL_KEY, "a@b.vn");
    const { result } = renderHook(() => useRememberedLogin());
    expect(result.current.email).toBe("a@b.vn");
    expect(result.current.rememberMe).toBe(true);
  });

  it("keeps the remembered email in storage after the form mounts", () => {
    localStorage.setItem(REMEMBER_ME_KEY, "1");
    localStorage.setItem(REMEMBER_EMAIL_KEY, "a@b.vn");
    renderHook(() => useRememberedLogin());
    expect(localStorage.getItem(REMEMBER_EMAIL_KEY)).toBe("a@b.vn");
  });

  it("defaults to empty email and unchecked without storage", () => {
    const { result } = renderHook(() => useRememberedLogin());
    expect(result.current.email).toBe("");
    expect(result.current.rememberMe).toBe(false);
  });

  it("lets the user edit the email", () => {
    localStorage.setItem(REMEMBER_EMAIL_KEY, "a@b.vn");
    const { result } = renderHook(() => useRememberedLogin());
    act(() => result.current.setEmail("c@d.vn"));
    expect(result.current.email).toBe("c@d.vn");
    act(() => result.current.setEmail(""));
    expect(result.current.email).toBe("");
  });

  it("unchecking clears the remembered email; checking stores the flag", () => {
    localStorage.setItem(REMEMBER_ME_KEY, "1");
    localStorage.setItem(REMEMBER_EMAIL_KEY, "a@b.vn");
    const { result } = renderHook(() => useRememberedLogin());
    act(() => result.current.setRememberMe(false));
    expect(result.current.rememberMe).toBe(false);
    expect(localStorage.getItem(REMEMBER_ME_KEY)).toBe("0");
    expect(localStorage.getItem(REMEMBER_EMAIL_KEY)).toBeNull();
    act(() => result.current.setRememberMe(true));
    expect(localStorage.getItem(REMEMBER_ME_KEY)).toBe("1");
  });

  it("rememberEmail stores the trimmed email only when remember me is on", () => {
    const { result } = renderHook(() => useRememberedLogin());
    act(() => result.current.rememberEmail(" x@y.vn "));
    expect(localStorage.getItem(REMEMBER_EMAIL_KEY)).toBeNull();
    act(() => result.current.setRememberMe(true));
    act(() => result.current.rememberEmail(" x@y.vn "));
    expect(localStorage.getItem(REMEMBER_EMAIL_KEY)).toBe("x@y.vn");
  });
});
