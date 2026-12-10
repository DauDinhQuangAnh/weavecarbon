import MitigationOperationsClient from "@/components/dashboard/mitigation-operations/MitigationOperationsClient";
import WhatIfSimulatorPanel from "@/components/dashboard/mitigation-operations/WhatIfSimulatorPanel";
import ScopedIntlProvider from "@/components/i18n/ScopedIntlProvider";
import { DASHBOARD_MITIGATION_OPERATIONS_NAMESPACES } from "@/lib/i18n/namespaces";

export default function MitigationOperationsPage() {
  return (
    <ScopedIntlProvider namespaces={DASHBOARD_MITIGATION_OPERATIONS_NAMESPACES}>
      <div className="space-y-6">
        <WhatIfSimulatorPanel />
        <MitigationOperationsClient />
      </div>
    </ScopedIntlProvider>
  );
}
