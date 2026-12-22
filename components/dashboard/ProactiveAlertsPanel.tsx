"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, BellRing, CheckCheck, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import SectionCard from "@/components/app/SectionCard";
import { Button } from "@/components/ui/button";
import { proactiveAlertsApi, type ProactiveAlert } from "@/lib/aiReportsApi";

export default function ProactiveAlertsPanel() {
  const [items, setItems] = useState<ProactiveAlert[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await proactiveAlertsApi.list(false);
      setError(null);
      setItems(data.items);
      setUnreadCount(data.unreadCount);
    } catch {
      setError("Không tải được cảnh báo. Hãy thử lại.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const scanNow = async () => {
    setScanning(true);
    try {
      await proactiveAlertsApi.scan();
      await load();
    } catch {
      setError("Quét cảnh báo thất bại. Hãy thử lại hoặc kiểm tra quyền quản trị.");
    } finally {
      setScanning(false);
    }
  };

  const markRead = async (id: string) => {
    await proactiveAlertsApi.markRead(id);
    await load();
  };

  const markAllRead = async () => {
    await proactiveAlertsApi.markAllRead();
    await load();
  };

  return (
    <SectionCard
      title={`Cảnh báo tuân thủ & dữ liệu chủ động${unreadCount > 0 ? ` (${unreadCount} chưa đọc)` : ""}`}
      description="Tự động quét chứng từ sắp hết hạn, thiết bị WeaveNode mất kết nối và yêu cầu nhà cung cấp quá hạn."
      actions={
        <div className="flex items-center gap-1.5">
          {unreadCount > 0 && (
            <Button size="sm" variant="ghost" onClick={() => void markAllRead()}>
              <CheckCheck className="mr-1 h-3.5 w-3.5" /> Đã đọc tất cả
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={scanning} onClick={() => void scanNow()}>
            {scanning ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="mr-1.5 h-3.5 w-3.5" />}
            Quét cảnh báo ngay
          </Button>
        </div>
      }
    >
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : loading ? (
        <p className="text-xs text-muted-foreground">Đang tải cảnh báo…</p>
      ) : items.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-xs text-muted-foreground">
          <BellRing className="h-4 w-4 text-primary" />
          Chưa có cảnh báo mới. Bấm “Quét cảnh báo ngay” để kiểm tra hồ sơ, thiết bị và nhà cung cấp.
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((alert) => (
            <div
              key={alert.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 text-xs sm:flex-row sm:items-center ${
                alert.isRead ? "border-border/60 bg-background opacity-75" : "border-warning/40 bg-warning/5"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`h-3.5 w-3.5 ${
                      alert.severity === "critical" ? "text-destructive" : "text-warning"
                    }`}
                  />
                  <span className="font-semibold text-foreground">{alert.title}</span>
                  {!alert.isRead && (
                    <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                      Mới
                    </span>
                  )}
                </div>
                <p className="text-muted-foreground">{alert.message}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Link
                  href={alert.actionUrl}
                  className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/5 px-2.5 py-1.5 font-medium text-primary hover:bg-primary/10"
                >
                  Xử lý <ExternalLink className="h-3 w-3" />
                </Link>
                {!alert.isRead && (
                  <Button size="sm" variant="ghost" onClick={() => void markRead(alert.id)}>
                    Đã đọc
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
