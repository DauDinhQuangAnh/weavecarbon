import React from "react";
import ScopedIntlProvider from "@/components/i18n/ScopedIntlProvider";
import DemoShellSwitcher from "@/components/demo/DemoShellSwitcher";
import { DASHBOARD_BASE_NAMESPACES } from "@/lib/i18n/namespaces";

const DemoLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <ScopedIntlProvider namespaces={DASHBOARD_BASE_NAMESPACES}>
      <DemoShellSwitcher>{children}</DemoShellSwitcher>
    </ScopedIntlProvider>
  );
};

export default DemoLayout;
