"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAppRoutes } from "@/lib/demo/routes";
import { workspaceApi, type GlobalSearchItem } from "@/lib/aiReportsApi";
import {
  isMenuPathVisibleForProfile,
  type WorkspaceProfile,
} from "@/lib/workspace/workspaceProfile";

const FALLBACK_ITEMS: GlobalSearchItem[] = [
  { id: "p:/overview", type: "page", title: "Tổng quan (Overview)", subtitle: "/overview", href: "/overview" },
  { id: "p:/report-builder", type: "page", title: "Báo cáo AI (BC-01..BC-15)", subtitle: "/report-builder", href: "/report-builder" },
  { id: "p:/facilities", type: "page", title: "Cơ sở & Quy trình sản xuất", subtitle: "/facilities", href: "/facilities" },
  { id: "p:/products", type: "page", title: "Sản phẩm & PCF", subtitle: "/products", href: "/products" },
  { id: "p:/activity-data", type: "page", title: "Dữ liệu hoạt động, OCR & Nhập Excel", subtitle: "/activity-data", href: "/activity-data" },
  { id: "p:/evidence", type: "page", title: "Kho chứng từ (Evidence)", subtitle: "/evidence", href: "/evidence" },
  { id: "p:/suppliers", type: "page", title: "Nhà cung cấp & Magic-Link", subtitle: "/suppliers", href: "/suppliers" },
  { id: "p:/logistics", type: "page", title: "Logistics & Vận chuyển", subtitle: "/logistics", href: "/logistics" },
  { id: "p:/emissions", type: "page", title: "Phát thải & Điểm nóng (Scope 1–2–3)", subtitle: "/emissions", href: "/emissions" },
  { id: "p:/mitigation-operations", type: "page", title: "Giảm phát thải & What-If", subtitle: "/mitigation-operations", href: "/mitigation-operations" },
  { id: "p:/vietnam-carbon", type: "page", title: "Carbon Việt Nam & Mẫu 06 (VN MRV)", subtitle: "/vietnam-carbon", href: "/vietnam-carbon" },
  { id: "p:/export", type: "page", title: "Xuất khẩu & Tuân thủ thị trường", subtitle: "/export", href: "/export" },
  { id: "p:/verification", type: "page", title: "Kiểm toán, Xác minh & Nhật ký", subtitle: "/verification", href: "/verification" },
  { id: "p:/inbox", type: "page", title: "Cảnh báo tuân thủ (Inbox)", subtitle: "/inbox", href: "/inbox" },
  { id: "p:/settings", type: "page", title: "Cài đặt, Chế độ vận hành & Pilot", subtitle: "/settings", href: "/settings" },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  workspaceProfile?: WorkspaceProfile;
}

export default function CommandPalette({ open, onClose, workspaceProfile }: CommandPaletteProps) {
  const router = useRouter();
  const appRoutes = useAppRoutes();
  const [query, setQuery] = useState("");
  const visibleFallback = useMemo(
    () =>
      workspaceProfile
        ? FALLBACK_ITEMS.filter((item) => isMenuPathVisibleForProfile(item.href, workspaceProfile))
        : FALLBACK_ITEMS,
    [workspaceProfile]
  );
  const [items, setItems] = useState<GlobalSearchItem[]>(visibleFallback);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      workspaceApi
        .search(query)
        .then((res) => {
          if (!alive) return;
          const filtered = (res.items || []).filter((item) => {
            if (!workspaceProfile || item.type !== "page") return true;
            return isMenuPathVisibleForProfile(item.href, workspaceProfile);
          });
          setItems(filtered.length ? filtered : visibleFallback);
        })
        .catch(() => {
          if (!alive) return;
          const q = query.trim().toLowerCase();
          setItems(
            q
              ? visibleFallback.filter((i) => i.title.toLowerCase().includes(q) || i.href.includes(q))
              : visibleFallback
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
  }, [open, query, visibleFallback, workspaceProfile]);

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
