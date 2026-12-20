"use client";

import React from "react";
import { Activity, ScanText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ActivityDataClient from "@/components/dashboard/industrial/ActivityDataClient";
import ActivityIntakeHub from "@/components/dashboard/intake/ActivityIntakeHub";

export default function DemoActivityDataWorkspace() {
  return (
    <Tabs defaultValue="activity" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="activity" data-demo-target="activity-tab-ledger">
            <Activity className="h-3.5 w-3.5" />
            Dữ liệu hoạt động
          </TabsTrigger>
          <TabsTrigger value="ai-intake" data-demo-target="activity-tab-ai-intake">
            <ScanText className="h-3.5 w-3.5" />
            Nhập chứng từ AI
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="activity" data-demo-target="activity-overview">
        <ActivityDataClient demo />
      </TabsContent>

      <TabsContent value="ai-intake">
        <ActivityIntakeHub demo />
      </TabsContent>
    </Tabs>
  );
}
