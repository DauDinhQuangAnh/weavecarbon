import React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ startLocalDemo: vi.fn(), user: null }) }));
import Header from "./Header";
import Hero from "./Hero";
import { LandingLanguageProvider } from "./LandingLanguage";

// HTML máy chủ là khung hình đầu tiên người dùng thấy (trước khi JS chạy).
// Thanh đầu trang và nội dung Hero phải hiện ngay, không chờ hiệu ứng.
const html = (node: React.ReactNode) => renderToString(<LandingLanguageProvider>{node}</LandingLanguageProvider>);

describe("trang chủ: khung hình đầu không trắng", () => {
  it("thanh đầu trang không bị đẩy ra ngoài màn hình khi chưa có JS", () => {
    const out = html(<Header />);
    const tag = out.match(/<header[^>]*>/)?.[0] ?? "";
    expect(tag).not.toMatch(/translateY\(-100/);
    expect(tag).not.toMatch(/opacity:\s*0/);
  });

  it("tiêu đề, mô tả và nút của Hero hiện ngay trong HTML máy chủ", () => {
    const out = html(<Hero />);
    const h1 = out.match(/<h1[^>]*>/)?.[0] ?? "";
    expect(h1).toBeTruthy();
    expect(h1).not.toMatch(/opacity:\s*0/);
    const hiddenText = [...out.matchAll(/<(div|p|h1)[^>]*style="[^"]*opacity:\s*0[^"]*"[^>]*>([^<]*)/g)]
      .filter((m) => m[2].trim().length > 0);
    expect(hiddenText).toEqual([]);
  });
});
