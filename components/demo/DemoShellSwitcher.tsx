"use client";

import React from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import DashboardSidebarShell from "@/components/dashboard/DashboardSidebarShell";
import DashboardLayoutContent from "@/components/dashboard/DashboardLayoutContent";
import DemoProvider from "@/components/demo/DemoProvider";
import B2BDemoBannerSlot from "@/components/demo/B2BDemoBannerSlot";
import {
  DemoAutoPlayProvider,
  useDemoAutoPlay,
} from "@/components/demo/autoPlay/DemoAutoPlayContext";
import { DashboardProvider } from "@/contexts/DashboardContext";
import RouteWeaveyChat from "@/components/ui/RouteWeaveyChat";
import { isDemoB2CPath } from "@/lib/demo/routes";

const DemoAutoPlayOverlay = dynamic(
  () => import("@/components/demo/autoPlay/DemoAutoPlayOverlay"),
  { ssr: false }
);

function DemoAutoPlayHost() {
  const { isOpen, sessionNonce } = useDemoAutoPlay();
  if (!isOpen) return null;
  return <DemoAutoPlayOverlay key={sessionNonce} />;
}

export default function DemoShellSwitcher({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (isDemoB2CPath(pathname)) {
    return <>{children}</>;
  }

  return (
    <DashboardProvider>
      <DemoProvider>
        <DemoAutoPlayProvider>
          <div className="app-contrast relative flex min-h-dvh w-full flex-col overflow-x-clip lg:flex-row">
            <div
              aria-hidden
              className="pointer-events-none fixed -left-24 top-24 z-0 h-72 w-72 rounded-full bg-primary/10 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none fixed -right-20 bottom-0 z-0 h-80 w-80 rounded-full bg-accent/15 blur-3xl"
            />
            <DashboardSidebarShell company={null} />
            <main className="relative z-10 flex min-h-dvh flex-1 flex-col overflow-x-clip overflow-y-auto lg:pl-64">
              <DashboardLayoutContent topSlot={<B2BDemoBannerSlot />}>
                {children}
              </DashboardLayoutContent>
            </main>
            <RouteWeaveyChat />
            <DemoAutoPlayHost />
          </div>
        </DemoAutoPlayProvider>
      </DemoProvider>
    </DashboardProvider>
  );
}
