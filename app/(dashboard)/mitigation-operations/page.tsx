import MitigationWorkspaceClient from "@/components/dashboard/mitigation-operations/MitigationWorkspaceClient";
import ScopedIntlProvider from "@/components/i18n/ScopedIntlProvider";
import { DASHBOARD_MITIGATION_OPERATIONS_NAMESPACES } from "@/lib/i18n/namespaces";

export default function MitigationOperationsPage() {
  return (
    <ScopedIntlProvider namespaces={DASHBOARD_MITIGATION_OPERATIONS_NAMESPACES}>
      <MitigationWorkspaceClient />
    </ScopedIntlProvider>
  );
}
