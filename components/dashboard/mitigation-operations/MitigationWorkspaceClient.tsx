"use client";

import React from "react";
import Link from "next/link";
import { Sliders, Target } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MitigationOperationsClient from "@/components/dashboard/mitigation-operations/MitigationOperationsClient";
import WhatIfSimulatorPanel from "@/components/dashboard/mitigation-operations/WhatIfSimulatorPanel";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspaceProfile } from "@/hooks/useWorkspaceProfile";
import { useAppRoutes } from "@/lib/demo/routes";

export default function MitigationWorkspaceClient({ demo = false }: { demo?: boolean }) {
  const { user, isDemoSession } = useAuth();
  const routes = useAppRoutes();
  const { profile } = useWorkspaceProfile(
    user?.company_id ? { id: user.company_id } : null,
    demo || isDemoSession
  );

  return (
    <Tabs defaultValue="what-if" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="what-if">
            <Sliders className="h-3.5 w-3.5" />
            Mô phỏng What-If
          </TabsTrigger>
          <TabsTrigger value="operations">
            <Target className="h-3.5 w-3.5" />
            {profile.pilots.quotaAllowances
              ? "Sáng kiến, Kịch bản & Hạn ngạch (VN ETS)"
              : "Sáng kiến & Kịch bản giảm phát thải"}
          </TabsTrigger>
        </TabsList>

        {!profile.pilots.quotaAllowances ? (
          <Link
            href={routes.toAppPath("/settings")}
            prefetch={false}
            className="text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            Quản trị Hạn ngạch VN ETS đang ẩn (Thí điểm) · Bật trong Cài đặt →
          </Link>
        ) : null}
      </div>

      <TabsContent value="what-if">
        <WhatIfSimulatorPanel />
      </TabsContent>

      <TabsContent value="operations">
        <MitigationOperationsClient
          demo={demo}
          showQuotaSections={profile.pilots.quotaAllowances}
        />
      </TabsContent>
    </Tabs>
  );
}
