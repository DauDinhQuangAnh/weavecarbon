"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CalendarClock, Loader2, Play, Plus, Trash2 } from "lucide-react";
import SectionCard from "@/components/app/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  aiReportSchedulesApi,
  type AiReportCode,
  type AiReportDefinition,
  type AiReportLocale,
  type AiReportSchedule,
} from "@/lib/aiReportsApi";
import { isApiError } from "@/lib/apiClient";

interface AiReportSchedulesPanelProps {
  definitions: AiReportDefinition[];
  onTriggered?: () => void;
}

export default function AiReportSchedulesPanel({ definitions, onTriggered }: AiReportSchedulesPanelProps) {
  const [schedules, setSchedules] = useState<AiReportSchedule[]>([]);
  const [code, setCode] = useState<AiReportCode>("BC-01");
  const [locale, setLocale] = useState<AiReportLocale>("vi");
  const [frequency, setFrequency] = useState<"monthly" | "quarterly">("monthly");
  const [dayOfMonth, setDayOfMonth] = useState("5");
  const [cnCode, setCnCode] = useState("");
  const [recipients, setRecipients] = useState("");
  const [busy, setBusy] = useState(false);
  const [runningDue, setRunningDue] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setSchedules(await aiReportSchedulesApi.list());
    } catch {
      // Non-blocking in demo mode if schedules endpoint is unavailable
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await aiReportSchedulesApi.create({
        code,
        locale,
        frequency,
        params: code === "BC-08" ? { cnCode: cnCode.trim() } : undefined,
        dayOfMonth: Number(dayOfMonth) || 5,
        recipients: recipients
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setRecipients("");
      setNotice("Đã lưu lịch tạo báo cáo định kỳ.");
      await load();
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không thể tạo lịch báo cáo.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (item: AiReportSchedule) => {
    try {
      await aiReportSchedulesApi.update(item.id, { enabled: !item.enabled });
      await load();
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không cập nhật được lịch.");
    }
  };

  const remove = async (id: string) => {
    try {
      await aiReportSchedulesApi.remove(id);
      await load();
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không xóa được lịch.");
    }
  };

  const runDue = async () => {
    setRunningDue(true);
    setNotice(null);
    setError(null);
    try {
      const res = await aiReportSchedulesApi.runDue();
      setNotice(`Đã kiểm tra ${res.checked} lịch đến hạn, khởi tạo ${res.triggered.length} báo cáo.`);
      await load();
      if (res.failures?.length) setError(res.failures.map(f => f.reason).join(" · "));
      onTriggered?.();
    } catch (err) {
      setError(isApiError(err) ? err.message : "Không chạy được lịch đến hạn.");
    } finally {
      setRunningDue(false);
    }
  };

  return (
    <SectionCard
      title="Lịch tự động tạo Báo cáo AI"
      description="Hệ thống tự tổng hợp kỳ trước theo giờ Việt Nam (UTC+7) vào ngày định kỳ hàng tháng hoặc hàng quý."
      actions={
        <Button size="sm" variant="outline" disabled={runningDue} onClick={() => void runDue()}>
          {runningDue ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Play className="mr-1.5 h-3.5 w-3.5" />}
          Chạy lịch đến hạn
        </Button>
      }
    >
      <form onSubmit={(e) => void create(e)} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1">
          <label htmlFor="sched-code" className="text-xs font-medium">Loại báo cáo</label>
          <select
            id="sched-code"
            className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
            value={code}
            onChange={(e) => setCode(e.target.value as AiReportCode)}
          >
            {(definitions.length ? definitions : [{ code: "BC-01" as AiReportCode, title: "Báo cáo carbon định kỳ" }]).map((d) => (
              <option key={d.code} value={d.code}>
                {d.code} — {d.title}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="sched-freq" className="text-xs font-medium">Chu kỳ</label>
          <select
            id="sched-freq"
            className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as "monthly" | "quarterly")}
          >
            <option value="monthly">Hàng tháng</option>
            <option value="quarterly">Hàng quý</option>
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor="sched-day" className="text-xs font-medium">Ngày chạy (1–28)</label>
          <Input id="sched-day" type="number" min={1} max={28} value={dayOfMonth} onChange={(e) => setDayOfMonth(e.target.value)} />
        </div>
        <div className="space-y-1">
          <label htmlFor="sched-locale" className="text-xs font-medium">Ngôn ngữ</label>
          <select
            id="sched-locale"
            className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm"
            value={locale}
            onChange={(e) => setLocale(e.target.value as AiReportLocale)}
          >
            <option value="vi">Tiếng Việt (VI)</option>
            <option value="en">English (EN)</option>
          </select>
        </div>
        <div className="flex items-end">
          <Button type="submit" size="sm" className="h-9 w-full" disabled={busy}>
            {busy ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-1.5 h-3.5 w-3.5" />}
            Thêm lịch
          </Button>
        </div>
        <div className="space-y-1 sm:col-span-2 lg:col-span-5">
          {code === "BC-08" && <label className="block text-xs font-medium">
            Mã CN của hàng
            <Input required value={cnCode} onChange={e => setCnCode(e.target.value)} placeholder="7208 51 00" />
          </label>}
          <label htmlFor="sched-recipients" className="text-xs font-medium">Email nhận thông báo (phân cách dấu phẩy, tùy chọn)</label>
          <Input id="sched-recipients" placeholder="esg@company.vn, director@company.vn" value={recipients} onChange={(e) => setRecipients(e.target.value)} />
        </div>
      </form>

      {notice && <p className="mt-3 text-xs text-primary">{notice}</p>}
      {error && <p role="alert" className="mt-3 text-xs text-destructive">{error}</p>}

      {schedules.length > 0 && (
        <div className="mt-4 divide-y divide-border/60 rounded-xl border border-border">
          {schedules.map((s) => (
            <div key={s.id} className="flex flex-col justify-between gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="h-4 w-4 text-primary" />
                <div>
                  <p className="font-medium text-foreground">
                    <span className="font-mono text-primary">{s.code}</span> · {s.frequency === "monthly" ? "Hàng tháng" : "Hàng quý"} (ngày {s.dayOfMonth}) ·{" "}
                    <span className="uppercase">{s.locale}</span>
                  </p>
                  {s.lastError && <p className="text-destructive" role="alert">{s.lastError}</p>}
                  <p className="text-muted-foreground">
                    Kỳ chạy tiếp theo: {new Date(s.nextRunAt).toLocaleString("vi-VN")}
                    {s.recipients.length > 0 ? ` · ${s.recipients.join(", ")}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant={s.enabled ? "outline" : "secondary"} onClick={() => void toggle(s)}>
                  {s.enabled ? "Đang bật" : "Đang tạm dừng"}
                </Button>
                <Button size="icon" variant="ghost" aria-label="Xóa lịch" onClick={() => void remove(s.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
