"use client";

import React from "react";
import Link from "next/link";
import { Activity, DatabaseZap, ScanText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ActivityDataClient from "@/components/dashboard/industrial/ActivityDataClient";
import ActivityIntakeHub from "@/components/dashboard/intake/ActivityIntakeHub";
import { useAppRoutes } from "@/lib/demo/routes";

export default function ActivityWorkspaceClient({ demo = false }: { demo?: boolean }) {
  const routes = useAppRoutes();

  return (
    <Tabs defaultValue="ledger" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="ledger">
            <Activity className="h-3.5 w-3.5" />
            Sổ cái hoạt động
          </TabsTrigger>
          <TabsTrigger value="intake">
            <ScanText className="h-3.5 w-3.5" />
            Quét hóa đơn OCR &amp; Nhập Excel
          </TabsTrigger>
        </TabsList>

        <Link
          href={routes.toAppPath("/data-quality")}
          prefetch={false}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        >
          <DatabaseZap className="h-3.5 w-3.5 text-primary" />
          Chất lượng dữ liệu (DQL) &amp; Hệ số →
        </Link>
      </div>

      <TabsContent value="ledger">
        <ActivityDataClient demo={demo} />
      </TabsContent>

      <TabsContent value="intake">
        <ActivityIntakeHub demo={demo} />
      </TabsContent>
    </Tabs>
  );
}
