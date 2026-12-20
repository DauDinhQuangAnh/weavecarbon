"use client";

import React from "react";
import { Sliders, Target } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MitigationOperationsClient from "@/components/dashboard/mitigation-operations/MitigationOperationsClient";
import WhatIfSimulatorPanel from "@/components/dashboard/mitigation-operations/WhatIfSimulatorPanel";

export default function DemoMitigationWorkspace() {
  return (
    <Tabs defaultValue="operations" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="operations" data-demo-target="mitigation-tab-operations">
            <Target className="h-3.5 w-3.5" />
            Sáng kiến &amp; Hạn ngạch
          </TabsTrigger>
          <TabsTrigger value="what-if" data-demo-target="mitigation-tab-whatif">
            <Sliders className="h-3.5 w-3.5" />
            What-If
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="operations" data-demo-target="mitigation-overview">
        <MitigationOperationsClient demo />
      </TabsContent>

      <TabsContent value="what-if">
        <WhatIfSimulatorPanel />
      </TabsContent>
    </Tabs>
  );
}
