"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAppRoutes } from "@/lib/demo/routes";
import { workspaceApi, type GlobalSearchItem } from "@/lib/aiReportsApi";

const FALLBACK_ITEMS: GlobalSearchItem[] = [
  { id: "p:/overview", type: "page", title: "Tổng quan (Overview)", subtitle: "/overview", href: "/overview" },
  { id: "p:/report-builder", type: "page", title: "Báo cáo AI (BC-01..BC-15)", subtitle: "/report-builder", href: "/report-builder" },
  { id: "p:/activity-data", type: "page", title: "Dữ liệu hoạt động, OCR & Nhập Excel", subtitle: "/activity-data", href: "/activity-data" },
  { id: "p:/emissions", type: "page", title: "Kiểm kê KNK (Scope 1, 2, 3)", subtitle: "/emissions", href: "/emissions" },
  { id: "p:/products", type: "page", title: "Sản phẩm & PCF", subtitle: "/products", href: "/products" },
  { id: "p:/suppliers", type: "page", title: "Nhà cung cấp & Magic-Link", subtitle: "/suppliers", href: "/suppliers" },
  { id: "p:/mitigation-operations", type: "page", title: "Lộ trình giảm phát thải & What-If", subtitle: "/mitigation-operations", href: "/mitigation-operations" },
  { id: "p:/vn-mrv", type: "page", title: "Kiểm kê Việt Nam & Mẫu 06", subtitle: "/vn-mrv", href: "/vn-mrv" },
  { id: "p:/inbox", type: "page", title: "Hộp thư cảnh báo (Inbox)", subtitle: "/inbox", href: "/inbox" },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const appRoutes = useAppRoutes();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<GlobalSearchItem[]>(FALLBACK_ITEMS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      workspaceApi
        .search(query)
        .then((res) => {
          if (alive) setItems(res.items.length ? res.items : FALLBACK_ITEMS);
        })
        .catch(() => {
          if (!alive) return;
          const q = query.trim().toLowerCase();
          setItems(
            q
              ? FALLBACK_ITEMS.filter((i) => i.title.toLowerCase().includes(q) || i.href.includes(q))
              : FALLBACK_ITEMS
          );
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    }, 150);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  if (!open) return null;

  const go = (href: string) => {
    onClose();
    setQuery("");
    router.push(appRoutes.toAppPath(href));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm nhanh toàn hệ thống"
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/45 px-4 pt-20 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-background shadow-2xl">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm trang, mã báo cáo BC-01..15, sản phẩm, nhà cung cấp…"
            className="h-8 border-0 px-0 shadow-none focus-visible:ring-0"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          <button type="button" aria-label="Đóng tìm kiếm" onClick={onClose} className="rounded p-1 text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">Không tìm thấy kết quả phù hợp.</p>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.href)}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{item.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.subtitle}</p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </button>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
          <span>Nhấn ESC để đóng</span>
          <span className="font-mono">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
